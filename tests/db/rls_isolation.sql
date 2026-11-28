-- Row-level security test: business isolation + team leader limits.
-- Run in the Supabase SQL editor (or via the Supabase MCP). Everything happens in one
-- transaction and is rolled back at the end by the final RAISE — nothing is saved.
-- Output: "RLS RESULTS: <n> passed, <m> failed" followed by each check.
do $$
declare
  v_org_a uuid := (select org_id from memberships m join users u on u.id = m.user_id where u.email = 'admin@financify.com' limit 1);
  v_admin uuid := (select auth_user_id from users where email = 'admin@financify.com');
  v_org_b uuid;
  v_tl_auth uuid := gen_random_uuid();
  v_tl text := 'TEST-AUTO-tl';
  v_evt_a text := (select id from events where org_id = v_org_a limit 1);
  n int;
  ok int := 0;
  bad int := 0;
  log text := '';
  procedure_result boolean;
begin
  -- ---------- setup (as table owner) ----------
  insert into organizations (name) values ('TEST-AUTO Other Biz') returning id into v_org_b;
  insert into events (id, title, client, "eventType", "eventDate", location, "staffNeeded", status, org_id, "createdBy")
    values ('TEST-AUTO-evt-b', 'Secret B event', 'x', 'Other', now() + interval '10 days', 'x', 1, 'open', v_org_b, 'admin-1');
  insert into auth.users (id, email, aud, role) values (v_tl_auth, 'test-auto-tl@example.invalid', 'authenticated', 'authenticated');
  insert into users (id, email, name, role, auth_user_id) values (v_tl, 'test-auto-tl@example.invalid', 'Test TL', 'team_leader', v_tl_auth);
  insert into memberships (org_id, user_id, role) values (v_org_a, v_tl, 'team_leader');

  -- ---------- as the ADMIN of business A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'admin@financify.com')::text, true);
  perform set_config('request.headers', json_build_object('x-org-id', v_org_b)::text, true);
  set local role authenticated;

  select count(*) into n from events;
  if n = 0 then ok := ok + 1; log := log || E'\n PASS admin asking for business B sees 0 events'; else bad := bad + 1; log := log || E'\n FAIL admin sees ' || n || ' events of business B'; end if;

  begin
    insert into events (id, title, client, "eventType", "eventDate", location, "staffNeeded", status, "createdBy")
      values ('TEST-AUTO-x1', 'hack', 'x', 'x', now(), 'x', 1, 'open', 'admin-1');
    bad := bad + 1; log := log || E'\n FAIL admin could create an event in business B';
  exception when others then ok := ok + 1; log := log || E'\n PASS admin cannot create events in business B';
  end;

  select count(*) into n from organizations where id = v_org_b;
  if n = 0 then ok := ok + 1; log := log || E'\n PASS admin cannot see business B'; else bad := bad + 1; log := log || E'\n FAIL admin can see business B'; end if;

  perform set_config('request.headers', json_build_object('x-org-id', v_org_a)::text, true);
  select count(*) into n from events where org_id = v_org_a;
  if n > 0 then ok := ok + 1; log := log || E'\n PASS admin sees own business events (' || n || ')'; else bad := bad + 1; log := log || E'\n FAIL admin sees none of own events'; end if;

  select count(*) into n from events where org_id = v_org_b;
  if n = 0 then ok := ok + 1; log := log || E'\n PASS business B events stay hidden from business A'; else bad := bad + 1; log := log || E'\n FAIL business B events leak into A'; end if;

  reset role;

  -- ---------- as a TEAM LEADER of business A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_tl_auth, 'role', 'authenticated', 'email', 'test-auto-tl@example.invalid')::text, true);
  perform set_config('request.headers', json_build_object('x-org-id', v_org_a)::text, true);
  set local role authenticated;

  select count(*) into n from events;
  if n > 0 then ok := ok + 1; log := log || E'\n PASS team leader sees business events'; else bad := bad + 1; log := log || E'\n FAIL team leader sees no events'; end if;

  select count(*) into n from events where id = 'TEST-AUTO-evt-b';
  if n = 0 then ok := ok + 1; log := log || E'\n PASS team leader cannot see other business events'; else bad := bad + 1; log := log || E'\n FAIL team leader sees other business event'; end if;

  begin
    insert into events (id, title, client, "eventType", "eventDate", location, "staffNeeded", status, "createdBy")
      values ('TEST-AUTO-x2', 'tl event', 'x', 'x', now(), 'x', 1, 'open', v_tl);
    bad := bad + 1; log := log || E'\n FAIL team leader could create an event';
  exception when others then ok := ok + 1; log := log || E'\n PASS team leader cannot create events';
  end;

  begin
    update users set role = 'admin' where id = v_tl;
    get diagnostics n = row_count;
    if n = 0 then ok := ok + 1; log := log || E'\n PASS team leader cannot promote themselves';
    else bad := bad + 1; log := log || E'\n FAIL team leader changed own role'; end if;
  exception when others then ok := ok + 1; log := log || E'\n PASS team leader cannot promote themselves';
  end;

  begin
    update memberships set role = 'admin' where user_id = v_tl;
    get diagnostics n = row_count;
    if n = 0 then ok := ok + 1; log := log || E'\n PASS team leader cannot change membership role';
    else bad := bad + 1; log := log || E'\n FAIL team leader changed membership role'; end if;
  exception when others then ok := ok + 1; log := log || E'\n PASS team leader cannot change membership role';
  end;

  begin
    perform invite_member('someone@example.com', 'team_leader');
    bad := bad + 1; log := log || E'\n FAIL team leader could invite';
  exception when others then ok := ok + 1; log := log || E'\n PASS team leader cannot invite people';
  end;

  select count(*) into n from staff_assignments where "teamLeaderId" <> v_tl;
  if n = 0 then ok := ok + 1; log := log || E'\n PASS team leader cannot see other leaders'' assignments'; else bad := bad + 1; log := log || E'\n FAIL team leader sees ' || n || ' other assignments'; end if;

  if v_evt_a is not null then
    begin
      insert into event_responses (id, "eventId", "teamLeaderId", available, "staffCount", message)
        values ('TEST-AUTO-r1', v_evt_a, 'tl-1', true, 1, 'spoof');
      bad := bad + 1; log := log || E'\n FAIL team leader could reply as someone else';
    exception when others then ok := ok + 1; log := log || E'\n PASS team leader cannot reply as another leader';
    end;
  end if;

  begin
    select count(*) into n from user_integrations;
    bad := bad + 1; log := log || E'\n FAIL user_integrations readable by a signed-in user';
  exception when others then ok := ok + 1; log := log || E'\n PASS user_integrations unreadable by signed-in users';
  end;

  begin
    select count(*) into n from app_secrets;
    bad := bad + 1; log := log || E'\n FAIL app_secrets readable by a signed-in user';
  exception when others then ok := ok + 1; log := log || E'\n PASS app_secrets unreadable by signed-in users';
  end;

  reset role;

  raise exception 'RLS RESULTS: % passed, % failed%', ok, bad, log;
end $$;
