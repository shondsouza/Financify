-- Account settings: keep the Financify profile email in step with the login email.
-- When a user changes their email from Settings → Account, Supabase Auth updates
-- auth.users.email once the confirmation link is clicked. This copies it to public.users.
-- Run in the Supabase SQL editor.

create or replace function public.sync_profile_email_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.email is distinct from old.email and new.email is not null then
    update public.users
       set email = lower(new.email), "updatedAt" = now()
     where auth_user_id = new.id;
  end if;
  return new;
end $$;

revoke all on function public.sync_profile_email_from_auth() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.sync_profile_email_from_auth();
