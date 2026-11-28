-- Chat: make new messages arrive live (Supabase Realtime).
--
-- msg_select used to check the conversation through simple_chat_conversations, whose own
-- RLS needs the x-org-id request header. Realtime evaluates RLS without request headers,
-- so every message looked invisible and no live events were delivered.
-- This helper checks the same rule (participant + active member of the conversation's
-- business) without depending on the header.

create or replace function public.can_access_conversation(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.simple_chat_conversations c
    where c.id = p_conversation
      and public.is_member(c.org_id)
      and public.app_user_id() in (c.user_a, c.user_b)
  )
$$;
revoke all on function public.can_access_conversation(uuid) from public, anon;
grant execute on function public.can_access_conversation(uuid) to authenticated;

drop policy if exists msg_select on public.simple_chat_messages;
create policy msg_select on public.simple_chat_messages
  for select to authenticated
  using (public.can_access_conversation(conversation_id));
