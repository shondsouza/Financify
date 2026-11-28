-- Financify is free and open source: no plans, trials or limits.
-- Run once in the Supabase SQL editor. Nothing is deleted: the old billing tables
-- (org_billing etc.) stay as they are, just unused.

-- 1) No more plan limits (team leaders, admins, events, "Pro" features).
--    Invite and other functions still call this, so it stays but does nothing.
create or replace function public._check_plan_limit(p_org uuid, p_what text)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return; -- free for everyone: nothing is limited
end $$;

drop trigger if exists events_plan_check on public.events;
drop trigger if exists wage_settings_plan_check on public.wage_settings;

-- 2) No more 14-day trial for new businesses.
drop trigger if exists org_billing_init on public.organizations;
