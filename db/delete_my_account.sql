-- Settings → Account → Delete account.
-- Called by the signed-in user (supabase.rpc('delete_my_account')) after the app has
-- re-checked their password. Run once in the Supabase SQL editor.
--
-- What it does:
--  • Refuses if the person is the only owner of a business other people still use
--    (they must remove those members first, so nobody is locked out of a business).
--  • Deletes businesses where they are the only member (with their events etc.).
--  • Removes their memberships, integrations (Google/Telegram tokens) and pending invites.
--  • Anonymises the profile instead of deleting it: past events, responses and pay
--    records reference it, and businesses must keep their wage history.
--  • Deletes the login (auth.users), so the email can be used for a new account.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_me text;
  v_email text;
  v_blocking text;
begin
  if v_uid is null then raise exception 'Not signed in'; end if;

  select id into v_me from public.users where auth_user_id = v_uid;
  select lower(email) into v_email from auth.users where id = v_uid;

  if v_me is not null then
    select o.name into v_blocking
    from public.memberships m
    join public.organizations o on o.id = m.org_id
    where m.user_id = v_me and m.role = 'owner' and m.is_active
      and not exists (select 1 from public.memberships m2
                      where m2.org_id = m.org_id and m2.role = 'owner' and m2.is_active and m2.user_id <> v_me)
      and exists (select 1 from public.memberships m3
                  where m3.org_id = m.org_id and m3.is_active and m3.user_id <> v_me)
    limit 1;
    if v_blocking is not null then
      raise exception 'You own "%" and other people still use it. Remove its team leaders first, then delete your account.', v_blocking;
    end if;

    -- businesses nobody else uses
    delete from public.organizations o
    where exists (select 1 from public.memberships m where m.org_id = o.id and m.user_id = v_me)
      and not exists (select 1 from public.memberships m where m.org_id = o.id and m.user_id <> v_me and m.is_active);

    delete from public.memberships where user_id = v_me;

    update public.users
       set name = 'Deleted account',
           email = 'deleted+' || id || '@deleted.invalid',
           phone = null,
           upi_id = null,
           password = null,
           "isActive" = false,
           auth_user_id = null,
           "updatedAt" = now()
     where id = v_me;
  end if;

  delete from public.user_integrations where auth_user_id = v_uid;
  if v_email is not null then
    delete from public.invitations where lower(email) = v_email and accepted_at is null;
  end if;

  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
