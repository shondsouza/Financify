-- Plans and billing (Razorpay Subscriptions).
--   free      3 team leaders · 1 admin · 10 new events a month
--   pro      25 team leaders · 3 admins · unlimited events · Pro tools
--   business  unlimited
-- New businesses get a 14-day Pro trial. Limits are enforced here, in the
-- database, so they hold whatever screen or API the request comes from.
-- Billing lives in its own table: admins may edit `organizations`, but only the
-- payment server (srv_* functions + INTEGRATIONS_SECRET) can change a plan.

create table if not exists public.org_billing (
  org_id uuid primary key references public.organizations(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'business')),
  billing_interval text check (billing_interval in ('monthly', 'yearly')),
  status text not null default 'none' check (status in ('none', 'created', 'authenticated', 'active', 'pending', 'halted', 'cancelled', 'completed')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  razorpay_subscription_id text unique,
  pending_plan text check (pending_plan in ('pro', 'business')),
  pending_interval text check (pending_interval in ('monthly', 'yearly')),
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.org_billing enable row level security;
drop policy if exists billing_select on public.org_billing;
create policy billing_select on public.org_billing for select using (public.is_member(org_id));

-- Razorpay webhook ids already handled (Razorpay may deliver the same event twice).
create table if not exists public.billing_events (
  id text primary key,
  event text not null,
  subscription_id text,
  received_at timestamptz not null default now()
);
alter table public.billing_events enable row level security;

-- Every business has a billing row; new ones start with a 14-day Pro trial.
create or replace function public._org_billing_init()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  insert into public.org_billing (org_id, trial_ends_at) values (new.id, now() + interval '14 days')
  on conflict (org_id) do nothing;
  return new;
end $$;
drop trigger if exists org_billing_init on public.organizations;
create trigger org_billing_init after insert on public.organizations
for each row execute function public._org_billing_init();

-- Existing businesses: start their 14-day trial today.
insert into public.org_billing (org_id, trial_ends_at)
select id, now() + interval '14 days' from public.organizations
on conflict (org_id) do nothing;

-- The plan a business is on right now (paid plan, grace period, or trial).
create or replace function public.org_plan(p_org uuid)
returns text language sql stable security definer set search_path to 'public' as $$
  select coalesce((
    select case
      when b.plan <> 'free' and b.status in ('active', 'authenticated', 'pending') then b.plan
      -- cancelled: keeps the plan until the paid period ends
      when b.plan <> 'free' and b.status in ('cancelled', 'completed') and b.current_period_end > now() then b.plan
      -- payment failed for good: 7 days of grace after the period ends
      when b.plan <> 'free' and b.status = 'halted' and b.current_period_end + interval '7 days' > now() then b.plan
      when b.trial_ends_at > now() then 'pro'
      else 'free'
    end
    from public.org_billing b where b.org_id = p_org
  ), 'free')
$$;

-- Limits per plan (null = unlimited).
create or replace function public.plan_limits(p_plan text)
returns table (team_leaders int, admins int, events_per_month int)
language sql immutable as $$
  select v.tl, v.ad, v.ev from (values
    ('free', 3, 1, 10),
    ('pro', 25, 3, null::int),
    ('business', null::int, null::int, null::int)
  ) v(plan, tl, ad, ev) where v.plan = coalesce(p_plan, 'free')
$$;

-- Current usage. Pending (unanswered, unexpired) invites count, so a business
-- can't send 50 invites while it still has room for 3.
create or replace function public.org_usage(p_org uuid)
returns table (team_leaders int, admins int, events_this_month int)
language sql stable security definer set search_path to 'public' as $$
  select
    (select count(*) from public.memberships m where m.org_id = p_org and m.is_active and m.role = 'team_leader')::int
      + (select count(*) from public.invitations i where i.org_id = p_org and i.role = 'team_leader'
           and i.accepted_at is null and i.declined_at is null and i.expires_at > now())::int,
    (select count(*) from public.memberships m where m.org_id = p_org and m.is_active and m.role in ('owner', 'admin'))::int
      + (select count(*) from public.invitations i where i.org_id = p_org and i.role = 'admin'
           and i.accepted_at is null and i.declined_at is null and i.expires_at > now())::int,
    (select count(*) from public.events e where e.org_id = p_org and e."createdAt" >= date_trunc('month', now()))::int
$$;

-- Raises a readable error when an action would go over the plan.
create or replace function public._check_plan_limit(p_org uuid, p_what text)
returns void language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_plan text := public.org_plan(p_org);
  l record; u record;
  v_name text := initcap(v_plan);
begin
  select * into l from public.plan_limits(v_plan);
  select * into u from public.org_usage(p_org);
  if p_what = 'team_leader' and l.team_leaders is not null and u.team_leaders >= l.team_leaders then
    raise exception 'PLAN_LIMIT: The % plan allows % team leaders (including invites waiting for a reply). Upgrade in Billing to add more.', v_name, l.team_leaders;
  elsif p_what = 'admin' and l.admins is not null and u.admins >= l.admins then
    raise exception 'PLAN_LIMIT: The % plan allows % admin%. Upgrade in Billing to add more.', v_name, l.admins, case when l.admins = 1 then '' else 's' end;
  elsif p_what = 'event' and l.events_per_month is not null and u.events_this_month >= l.events_per_month then
    raise exception 'PLAN_LIMIT: The % plan allows % new events a month. Upgrade in Billing for unlimited events.', v_name, l.events_per_month;
  elsif p_what = 'pro' and v_plan = 'free' then
    raise exception 'PLAN_LIMIT: This is a Pro feature. Upgrade in Billing to use it.';
  end if;
end $$;

-- invite_member: same as before, plus the plan check.
create or replace function public.invite_member(p_email text, p_role text default 'team_leader')
returns table (token text, expires_at timestamptz)
language plpgsql security definer set search_path to 'public' as $$
declare v_org uuid := public.active_org_id(); v_email text := lower(trim(p_email));
begin
  if not public.is_org_admin(v_org) then raise exception 'Only admins can invite people'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
  if p_role not in ('admin', 'team_leader') then raise exception 'Invalid role'; end if;
  if exists (select 1 from public.memberships m join public.users u on u.id = m.user_id
             where m.org_id = v_org and lower(u.email) = v_email and m.is_active) then
    raise exception 'This person is already a member of this business';
  end if;
  -- an earlier invite to the same email is replaced, so it doesn't count twice
  delete from public.invitations i where i.org_id = v_org and lower(i.email) = v_email and i.accepted_at is null;
  perform public._check_plan_limit(v_org, p_role);
  return query
    insert into public.invitations (org_id, email, role, invited_by)
    values (v_org, v_email, p_role, public.app_user_id())
    returning invitations.token, invitations.expires_at;
end $$;

-- New events: monthly limit on Free.
create or replace function public._events_plan_check()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public._check_plan_limit(new.org_id, 'event');
  return new;
end $$;
drop trigger if exists events_plan_check on public.events;
create trigger events_plan_check before insert on public.events
for each row execute function public._events_plan_check();

-- Custom wage rules are a Pro feature (the defaults keep working on Free).
create or replace function public._wage_settings_plan_check()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if (new."basePay", new."standardHours", new."overtimeRate") is distinct from (old."basePay", old."standardHours", old."overtimeRate") then
    perform public._check_plan_limit(new.org_id, 'pro');
  end if;
  return new;
end $$;
drop trigger if exists wage_settings_plan_check on public.wage_settings;
create trigger wage_settings_plan_check before update on public.wage_settings
for each row execute function public._wage_settings_plan_check();

-- Everything the Billing page needs, for the active business.
create or replace function public.my_billing()
returns table (
  plan text, effective_plan text, status text, billing_interval text, trial_ends_at timestamptz,
  current_period_end timestamptz, cancel_at_period_end boolean, is_admin boolean,
  team_leaders int, admins int, events_this_month int,
  limit_team_leaders int, limit_admins int, limit_events int
)
language plpgsql stable security definer set search_path to 'public' as $$
declare v_org uuid := public.active_org_id(); v_eff text;
begin
  if v_org is null or not public.is_member(v_org) then raise exception 'Not a member of this business'; end if;
  v_eff := public.org_plan(v_org);
  return query
    select b.plan, v_eff, b.status, b.billing_interval, b.trial_ends_at, b.current_period_end, b.cancel_at_period_end,
           public.is_org_admin(v_org), u.team_leaders, u.admins, u.events_this_month,
           l.team_leaders, l.admins, l.events_per_month
    from public.org_billing b, public.org_usage(v_org) u, public.plan_limits(v_eff) l
    where b.org_id = v_org;
end $$;

-- ---------- payment server only (INTEGRATIONS_SECRET) ----------
-- Checkout started: remember which plan this Razorpay subscription is for.
create or replace function public.srv_billing_checkout(p_secret text, p_org uuid, p_subscription_id text, p_plan text, p_interval text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform public._srv_check(p_secret);
  if p_plan not in ('pro', 'business') or p_interval not in ('monthly', 'yearly') then raise exception 'Invalid plan'; end if;
  insert into public.org_billing (org_id) values (p_org) on conflict (org_id) do nothing;
  -- a live subscription stays in place until the new one is paid for (the webhook
  -- finds the new one through the org id in its notes)
  update public.org_billing
     set pending_plan = p_plan, pending_interval = p_interval, updated_at = now(),
         razorpay_subscription_id = case when status in ('active', 'authenticated', 'pending') then razorpay_subscription_id else p_subscription_id end,
         status = case when status in ('active', 'authenticated', 'pending') then status else 'created' end
   where org_id = p_org;
end $$;

-- Razorpay told us about a subscription (webhook or checkout verification).
-- p_status: Razorpay's subscription status. Returns the org id, or null if unknown.
create or replace function public.srv_billing_update(
  p_secret text, p_subscription_id text, p_status text, p_period_end timestamptz,
  p_org uuid default null, p_plan text default null, p_interval text default null, p_event_id text default null, p_event text default null
)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_org uuid; v_status text := lower(p_status);
begin
  perform public._srv_check(p_secret);
  if p_event_id is not null then
    insert into public.billing_events (id, event, subscription_id) values (p_event_id, coalesce(p_event, ''), p_subscription_id)
    on conflict (id) do nothing;
    if not found then return null; end if; -- already handled
  end if;
  select org_id into v_org from public.org_billing where razorpay_subscription_id = p_subscription_id;
  if v_org is null and p_org is not null then
    -- a newer checkout for this business (its id is in the subscription notes)
    v_org := p_org;
    update public.org_billing set razorpay_subscription_id = p_subscription_id where org_id = v_org;
  end if;
  if v_org is null then return null; end if;
  if v_status not in ('created', 'authenticated', 'active', 'pending', 'halted', 'cancelled', 'completed') then return v_org; end if;

  update public.org_billing b set
    status = v_status,
    plan = case when v_status in ('authenticated', 'active') then coalesce(p_plan, b.pending_plan, b.plan) else b.plan end,
    billing_interval = case when v_status in ('authenticated', 'active') then coalesce(p_interval, b.pending_interval, b.billing_interval) else b.billing_interval end,
    current_period_end = coalesce(p_period_end, b.current_period_end),
    cancel_at_period_end = case when v_status in ('cancelled', 'completed') then false else b.cancel_at_period_end end,
    pending_plan = case when v_status in ('authenticated', 'active') then null else b.pending_plan end,
    pending_interval = case when v_status in ('authenticated', 'active') then null else b.pending_interval end,
    updated_at = now()
  where b.org_id = v_org;
  return v_org;
end $$;

create or replace function public.srv_billing_cancel_requested(p_secret text, p_org uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform public._srv_check(p_secret);
  update public.org_billing set cancel_at_period_end = true, updated_at = now() where org_id = p_org;
end $$;

create or replace function public.srv_billing_subscription(p_secret text, p_org uuid)
returns text language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform public._srv_check(p_secret);
  return (select razorpay_subscription_id from public.org_billing where org_id = p_org);
end $$;

revoke all on function public.org_plan(uuid) from public, anon;
revoke all on function public.org_usage(uuid) from public, anon;
revoke all on function public._check_plan_limit(uuid, text) from public, anon;
revoke all on function public.my_billing() from public, anon;
grant execute on function public.org_plan(uuid) to authenticated;
grant execute on function public.my_billing() to authenticated;
grant execute on function public.plan_limits(text) to authenticated, anon;
