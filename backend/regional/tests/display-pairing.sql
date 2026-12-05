-- Follows access.sql on a disposable regional project.
set plpgsql.check_asserts = on;
begin;
set local role service_role;
do $$
declare
    request_id uuid := gen_random_uuid();
    challenge jsonb;
begin
    challenge := home_display.start_display_pairing(request_id, repeat('a',64), repeat('b',64));
    assert (challenge->>'shortCode') ~ '^[A-HJ-NP-Z2-9]{6}$';
    assert (challenge->>'expiresAt')::timestamptz between clock_timestamp() + interval '9 minutes' and clock_timestamp() + interval '10 minutes';
    assert home_display.start_display_pairing(request_id, repeat('a',64), repeat('b',64)) = challenge;
    begin
        perform home_display.start_display_pairing(request_id, repeat('e',64), repeat('f',64));
        raise exception 'Conflicting retry accepted';
    exception when insufficient_privilege then null; end;
    perform set_config('test.challenge', challenge->>'id', true);
    perform set_config('test.code', challenge->>'shortCode', true);
    assert home_display.poll_display_pairing((challenge->>'id')::uuid, repeat('a',64)) = '{"paired":false}'::jsonb;
    begin
        perform home_display.display_board_snapshot((challenge->>'id')::uuid, repeat('b',64));
        raise exception 'Unclaimed display read board';
    exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000003';
do $$
begin
    begin
        perform home_display.claim_display(current_setting('test.home')::uuid, current_setting('test.challenge')::uuid, 'ambient', 'Hall');
        raise exception 'Member claimed a display';
    exception when insufficient_privilege then null; end;
    assert not has_function_privilege('authenticated','home_display.display_board_snapshot(uuid,text)','execute');
    assert not has_function_privilege('anon','home_display.start_display_pairing(uuid,text,text)','execute');
    assert not has_table_privilege('authenticated','home_display.displays','select');
end $$;

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
declare
    home uuid := current_setting('test.home')::uuid;
    other_home uuid := current_setting('test.other')::uuid;
    id uuid := current_setting('test.challenge')::uuid;
begin
    assert home_display.resolve_display_code(home,current_setting('test.code')) = id;
    begin
        perform home_display.claim_display(other_home,id,'ambient','Hall');
        raise exception 'Admin claimed a different household';
    exception when insufficient_privilege then null; end;
    begin
        perform home_display.claim_display(home,id,'missing','Hall');
        raise exception 'Nonexistent board accepted';
    exception when foreign_key_violation then null; end;
    perform home_display.save_board(home,'ambient', '{"layoutId":"ambient","private":"secret-source","widgets":[
      {"type":"clock","size":"F","settings":{"format":"24-hour","showSeconds":false,"private":"secret-token"}},
      {"type":"private","size":"F","value":"private-calendar"}]}',3);
    assert home_display.claim_display(home,id,'ambient','Hall') = id;
    assert home_display.claim_display(home,id,'ambient','Hall') = id;
    assert home_display.resolve_display_code(home,current_setting('test.code')) is null;
end $$;

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
do $$
declare
    id uuid := current_setting('test.challenge')::uuid;
    other_home uuid := current_setting('test.other')::uuid;
begin
    begin
        perform home_display.claim_display(other_home,id,'ambient','Hall');
        raise exception 'Second owner reused claimed challenge';
    exception when invalid_parameter_value then null; end;
    perform home_display.revoke_display(other_home,id);
    begin
        perform home_display.revoke_display(current_setting('test.home')::uuid,id);
        raise exception 'Owner of other household revoked a display';
    exception when insufficient_privilege then null; end;
end $$;

set local role service_role;
do $$
declare
    id uuid := current_setting('test.challenge')::uuid;
    result jsonb;
    second jsonb;
begin
    assert home_display.poll_display_pairing(id,repeat('a',64))->>'paired' = 'true';
    assert home_display.poll_display_pairing(id,repeat('a',64))->>'deviceId' = id::text;
    begin
        perform home_display.poll_display_pairing(id,repeat('b',64));
        raise exception 'Device credential accepted as pairing proof';
    exception when insufficient_privilege then null; end;
    begin
        perform home_display.display_board_snapshot(id,repeat('a',64));
        raise exception 'Pairing proof accepted as board credential';
    exception when insufficient_privilege then null; end;
    result := home_display.display_board_snapshot(id,repeat('b',64));
    assert result->>'boardId' = 'ambient' and result->>'layoutId' = 'ambient' and result->>'revision' = '4';
    assert result->'widgets' = '[{"type":"clock","size":"F","slotId":"slot-1","settings":{"format":"24-hour","showSeconds":false}}]'::jsonb;
    assert jsonb_array_length(result->'slots') = 1;
    assert result::text not like '%private%' and result::text not like '%secret%';
    second := home_display.start_display_pairing(gen_random_uuid(),repeat('c',64),repeat('d',64));
    perform set_config('test.second', second->>'id', true);
    perform set_config('test.second_code', second->>'shortCode', true);
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
begin
    perform home_display.save_board(current_setting('test.home')::uuid,'ambient',
      '{"layoutId":"family-hub","widgets":[
        {"type":"calendar","size":"M"},
        {"type":"clock","size":"M"},
        {"type":"clock","size":"S","slotId":"slot-4"},
        {"type":"clock","size":"S","slotId":"private-slot-name"},
        {"type":"clock","size":"S","slotId":"slot-6"}
      ]}',4);
end $$;
set local role service_role;
do $$
declare result jsonb;
begin
    result := home_display.display_board_snapshot(current_setting('test.challenge')::uuid,repeat('b',64));
    assert result->'widgets' = '[
      {"type":"clock","size":"M","slotId":"slot-2","settings":{}},
      {"type":"clock","size":"S","slotId":"slot-4","settings":{}}
    ]'::jsonb;
    assert result::text not like '%private-slot-name%';
end $$;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
do $$
declare
    home uuid := current_setting('test.other')::uuid;
begin
    for i in 1..20 loop
        assert home_display.resolve_display_code(home,'------') is null;
    end loop;
    assert home_display.resolve_display_code(home,current_setting('test.second_code')) is null;
    assert home_display.claim_display(home,current_setting('test.second')::uuid,'ambient','Other Hall') = current_setting('test.second')::uuid;
end $$;

set local role service_role;
do $$
declare
    id uuid := current_setting('test.second')::uuid;
begin
    assert home_display.display_board_snapshot(id,repeat('d',64))->'widgets' = '[]'::jsonb;
    begin
        perform home_display.display_board_snapshot(id,repeat('b',64));
        raise exception 'Valid first credential read foreign display';
    exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$
begin
    perform home_display.revoke_display(current_setting('test.home')::uuid,current_setting('test.challenge')::uuid);
    perform home_display.revoke_display(current_setting('test.home')::uuid,current_setting('test.challenge')::uuid);
end $$;

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
begin
    begin
        perform home_display.claim_display(current_setting('test.home')::uuid,current_setting('test.challenge')::uuid,'ambient','Hall');
        raise exception 'Approval replay revived revoked display';
    exception when invalid_parameter_value then null; end;
end $$;

reset role;
update home_display.displays set expires_at = clock_timestamp() where id = current_setting('test.second')::uuid;
update home_display.display_pairings set expires_at = clock_timestamp() where id = current_setting('test.second')::uuid;
set local role service_role;
do $$
declare expired uuid := current_setting('test.second')::uuid;
begin
    begin
        perform home_display.poll_display_pairing(expired,repeat('c',64));
        raise exception 'Expired proof accepted';
    exception when insufficient_privilege then null; end;
    begin
        perform home_display.display_board_snapshot(expired,repeat('d',64));
        raise exception 'Expired display credential accepted';
    exception when insufficient_privilege then null; end;
    begin
        perform home_display.display_board_snapshot(current_setting('test.challenge')::uuid,repeat('b',64));
        raise exception 'Revoked display still reads';
    exception when insufficient_privilege then null; end;
end $$;
rollback;
