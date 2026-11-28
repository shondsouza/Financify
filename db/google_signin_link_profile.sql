-- Google sign-in support.
-- First sign-in with a verified email (e.g. Google): attach the existing Financify profile
-- with that email (older accounts created before Supabase Auth) to this login.
-- Only verified emails count, so nobody can claim someone else's profile.
create or replace function public.link_my_profile()
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_verified boolean;
  v_id text;
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  select id into v_id from public.users where auth_user_id = v_uid;
  if v_id is not null then return v_id; end if; -- already linked

  select lower(a.email), a.email_confirmed_at is not null into v_email, v_verified
  from auth.users a where a.id = v_uid;
  if not coalesce(v_verified, false) or v_email is null then return null; end if;

  update public.users set auth_user_id = v_uid
  where lower(email) = v_email and auth_user_id is null
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.link_my_profile() from public, anon;
grant execute on function public.link_my_profile() to authenticated;
