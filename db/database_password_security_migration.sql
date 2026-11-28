-- Password security + wage_settings (applied to finance-tracker on 2026-11-27)
-- Safe to re-run.

create extension if not exists pgcrypto with schema extensions;

-- 1. Hash any plaintext password on insert/update (bcrypt via pgcrypto)
create or replace function public.hash_user_password()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.password is not null and new.password <> '' and new.password !~ '^\$2[aby]\$' then
    new.password := extensions.crypt(new.password, extensions.gen_salt('bf', 10));
  end if;
  return new;
end;
$$;

drop trigger if exists users_hash_password on public.users;
create trigger users_hash_password
  before insert or update of password on public.users
  for each row execute function public.hash_user_password();

-- 2. Hash every existing plaintext password
update public.users set password = password where password !~ '^\$2[aby]\$';

-- 3. API roles can never read the password column
revoke select on public.users from anon, authenticated;
grant select (id, email, name, role, phone, "isActive", "createdAt", "updatedAt")
  on public.users to anon, authenticated;

-- 4. Credential check inside the database; never returns the hash
create or replace function public.login_user(p_email text, p_password text)
returns table (
  id text, email text, name text, role text, phone text,
  "isActive" boolean, "createdAt" timestamptz, "updatedAt" timestamptz
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select u.id, u.email, u.name, u.role, u.phone, u."isActive", u."createdAt", u."updatedAt"
  from public.users u
  where lower(u.email) = lower(trim(p_email))
    and u.password is not null
    and u.password = extensions.crypt(p_password, u.password)
  limit 1;
$$;

revoke all on function public.login_user(text, text) from public;
grant execute on function public.login_user(text, text) to anon, authenticated;

-- 5. wage_settings (was missing in production)
create table if not exists public.wage_settings (
  id text primary key default 'default',
  "basePay" decimal(10,2) not null default 350.00,
  "standardHours" decimal(4,2) not null default 7.00,
  "overtimeRate" decimal(10,2) not null default 50.00,
  "updatedAt" timestamptz default now()
);
insert into public.wage_settings (id) values ('default') on conflict (id) do nothing;
alter table public.wage_settings enable row level security;
drop policy if exists "Allow all operations" on public.wage_settings;
create policy "Allow all operations" on public.wage_settings for all using (true) with check (true);
