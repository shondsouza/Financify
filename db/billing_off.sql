-- Financify is free for now: every business gets the top plan (no team, admin or event
-- limits, no Pro-only features). The billing tables, trial dates and functions stay as
-- they are, so paid plans can be switched back on later:
--   create or replace function public.billing_enabled() returns boolean
--   language sql immutable as $$ select true $$;
-- and set NEXT_PUBLIC_BILLING_ENABLED=true in the app.

create or replace function public.billing_enabled()
returns boolean
language sql
immutable
as $$ select false $$;

create or replace function public.org_plan(p_org uuid)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select case when not public.billing_enabled() then 'business' else coalesce((
    select case
      when b.plan <> 'free' and b.status in ('active', 'authenticated', 'pending') then b.plan
      when b.plan <> 'free' and b.status in ('cancelled', 'completed') and b.current_period_end > now() then b.plan
      when b.plan <> 'free' and b.status = 'halted' and b.current_period_end + interval '7 days' > now() then b.plan
      when b.trial_ends_at > now() then 'pro'
      else 'free'
    end
    from public.org_billing b where b.org_id = p_org
  ), 'free') end
$$;
