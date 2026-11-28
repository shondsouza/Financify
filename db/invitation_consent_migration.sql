-- Team leaders choose which businesses to join.
-- Before: every pending invite for an email was accepted automatically on login,
-- so any business that typed someone's email added them without asking.
-- After: invites wait until the person presses Join (or Decline), and a member
-- can leave a business they no longer work for.

alter table public.invitations add column if not exists declined_at timestamptz;

-- Invites waiting for the signed-in person (by their verified email).
create or replace function public.my_pending_invitations()
returns table (token text, org_id uuid, org_name text, role text, invited_by_name text, created_at timestamptz, expires_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select i.token, i.org_id, o.name, i.role, u.name, i.created_at, i.expires_at
  from public.invitations i
  join public.organizations o on o.id = i.org_id
  left join public.users u on u.id = i.invited_by
  where auth.uid() is not null
    and lower(i.email) = lower(auth.jwt() ->> 'email')
    and i.accepted_at is null
    and i.declined_at is null
    and i.expires_at > now()
    and not exists (
      select 1 from public.memberships m
      where m.org_id = i.org_id and m.user_id = public.app_user_id() and m.is_active
    )
  order by i.created_at
$$;

-- Say no to an invite. The business sees it as declined and can invite again later.
create or replace function public.decline_invitation(p_token text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_inv public.invitations%rowtype;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into v_inv from public.invitations where token = p_token for update;
  if not found then raise exception 'Invite not found'; end if;
  if lower(v_inv.email) <> lower(auth.jwt() ->> 'email') then raise exception 'This invite is for someone else'; end if;
  if v_inv.accepted_at is not null then raise exception 'This invite has already been accepted'; end if;
  update public.invitations set declined_at = now() where id = v_inv.id;
end $$;

-- Leave a business (team leaders and admins; the owner cannot leave their own business).
create or replace function public.leave_business(p_org uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_role text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select m.role into v_role from public.memberships m
  where m.org_id = p_org and m.user_id = public.app_user_id() and m.is_active;
  if not found then raise exception 'You are not a member of this business'; end if;
  if v_role = 'owner' then raise exception 'The owner cannot leave their own business'; end if;
  update public.memberships set is_active = false
  where org_id = p_org and user_id = public.app_user_id();
end $$;

-- Kept for compatibility, but never joins a business the person declined.
create or replace function public.accept_my_invitations(p_name text default null)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_email text := lower(auth.jwt() ->> 'email');
  v_name text := coalesce(nullif(trim(p_name), ''), nullif(trim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''));
  v_inv record;
  v_last uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  for v_inv in
    select token from public.invitations
    where lower(email) = v_email and accepted_at is null and declined_at is null and expires_at > now()
    order by created_at
  loop
    v_last := public.accept_invitation(v_inv.token, v_name);
  end loop;
  return v_last;
end $$;

-- A declined invite no longer counts as "admin added this email" at login.
create or replace function public.login_method(p_email text)
returns text
language sql
stable
security definer
set search_path to 'public', 'auth'
as $$
  select case
    when exists (select 1 from auth.users a where lower(a.email) = lower(trim(p_email))) then 'password'
    when exists (select 1 from public.users u where lower(u.email) = lower(trim(p_email))
                   and u.auth_user_id is null and u.password is not null) then 'password'
    when exists (select 1 from public.invitations i where lower(i.email) = lower(trim(p_email))
                   and i.accepted_at is null and i.declined_at is null and i.expires_at > now()) then 'create'
    else 'unknown'
  end
$$;

revoke all on function public.my_pending_invitations() from public, anon;
revoke all on function public.decline_invitation(text) from public, anon;
revoke all on function public.leave_business(uuid) from public, anon;
grant execute on function public.my_pending_invitations() to authenticated;
grant execute on function public.decline_invitation(text) to authenticated;
grant execute on function public.leave_business(uuid) to authenticated;
