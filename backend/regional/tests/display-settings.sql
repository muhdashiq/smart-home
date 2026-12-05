-- Uses the synthetic households and memberships from access.sql.
begin;
set plpgsql.check_asserts = on;
insert into home_display.displays (id, household_id, board_id, name, token_hash, expires_at)
    values ('10000000-0000-4000-8000-000000000001', current_setting('test.home')::uuid, 'ambient', 'Kitchen TV',
            sha256(decode(repeat('ef',32),'hex')), now() + interval '1 hour');
update home_display.households set default_theme = 'garden' where id = current_setting('test.home')::uuid;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
do $$
declare
    home uuid := current_setting('test.home')::uuid;
    screen record;
    device uuid := '10000000-0000-4000-8000-000000000001';
begin
    select * into screen from home_display.list_display_settings(home) where device_id = device;
    assert screen.theme = 'garden' and screen.theme_source = 'household' and screen.household_theme = 'garden';
    assert home_display.set_display_settings(home, device, 'Living room TV', 'midnight', screen.settings_revision) = 2;
    select * into screen from home_display.list_display_settings(home) where device_id = device;
    assert screen.theme = 'midnight' and screen.theme_source = 'display' and screen.display_name = 'Living room TV';
    begin
        perform home_display.set_display_settings(home, device, 'Stale name', 'daylight', 1);
        raise exception 'Stale device update succeeded';
    exception when serialization_failure then null; end;
    begin
        perform home_display.set_display_settings(home, device, 'Living room TV', 'unknown', 2);
        raise exception 'Invalid theme saved';
    exception when invalid_parameter_value then null; end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
declare home uuid := current_setting('test.home')::uuid;
begin
    assert home_display.set_display_settings(home, '10000000-0000-4000-8000-000000000001', 'Living room TV', null, 2) = 3;
    assert (select theme_source = 'household' and theme = 'garden' from home_display.list_display_settings(home)
            where device_id = '10000000-0000-4000-8000-000000000001');
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
do $$
begin
    begin
        perform home_display.set_display_settings(current_setting('test.other')::uuid,
            '10000000-0000-4000-8000-000000000001', 'Another room', 'garden', 3);
        raise exception 'Owner edited a different household device';
    exception when serialization_failure then null; end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000003';
do $$
begin
    begin
        perform home_display.list_display_settings(current_setting('test.home')::uuid);
        raise exception 'Member accessed display settings';
    exception when insufficient_privilege then null; end;
    begin
        perform home_display.set_display_settings(current_setting('test.home')::uuid,
            '10000000-0000-4000-8000-000000000001', 'Another room', 'garden', 3);
        raise exception 'Member edited device';
    exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role service_role;
do $$
declare snapshot jsonb;
begin
    snapshot := home_display.display_board_snapshot('10000000-0000-4000-8000-000000000001',repeat('ef',32));
    assert snapshot->>'theme' = 'garden' and snapshot->>'themeSource' = 'household';
    assert snapshot->>'displayName' = 'Living room TV' and snapshot->>'settingsRevision' = '3';
end $$;
rollback;
