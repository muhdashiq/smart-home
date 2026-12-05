-- Run with test.region set to EU or US on a fresh test database.
set plpgsql.check_asserts = on;
insert into home_display.project_region (region) values (current_setting('test.region'));
insert into auth.users values
  ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003'), ('00000000-0000-4000-8000-000000000004'),
  ('00000000-0000-4000-8000-000000000005');

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';

do $$
declare
    home uuid;
    other_region text := case current_setting('test.region') when 'US' then 'EU' else 'US' end;
begin
    begin
        perform home_display.create_household('Misrouted', other_region);
        raise exception 'Wrong-region creation succeeded';
    exception when foreign_key_violation then null; end;

    home := home_display.create_household('First household', current_setting('test.region'));
    perform set_config('test.home', home::text, false);
    assert home_display.my_role(home) = 'owner';
    assert (select count(*) from home_display.households) = 1;
    assert (select region from home_display.households) = current_setting('test.region');
    assert home_display.save_board(home, 'ambient', '{"widgets":[{"type":"clock","size":"F"}]}', 0) = 1;

    begin
        perform home_display.save_board(home, 'ambient', '{}', 0);
        raise exception 'Duplicate creation succeeded';
    exception when serialization_failure then null; end;
end
$$;

set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
do $$
declare
    other uuid;
begin
    other := home_display.create_household('Second household', current_setting('test.region'));
    perform set_config('test.other', other::text, false);
    assert (select count(*) from home_display.households) = 1;
    assert (select count(*) from home_display.boards) = 0;
    assert (select count(*) from home_display.memberships) = 1;
    assert home_display.my_role(current_setting('test.home')::uuid) is null;
    begin
        perform home_display.save_board(current_setting('test.home')::uuid, 'ambient', '{}', 1);
        raise exception 'Cross-household update succeeded';
    exception when insufficient_privilege then null; end;
    assert home_display.save_board(other, 'ambient', '{"widgets":[]}', 0) = 1;
end
$$;

reset role;
-- Model memberships that a trusted invite-acceptance flow has already approved.
insert into home_display.memberships values
  (current_setting('test.home')::uuid, '00000000-0000-4000-8000-000000000002', 'admin'),
  (current_setting('test.home')::uuid, '00000000-0000-4000-8000-000000000003', 'member'),
  (current_setting('test.home')::uuid, '00000000-0000-4000-8000-000000000004', 'viewer'),
  (current_setting('test.other')::uuid, '00000000-0000-4000-8000-000000000003', 'viewer');

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
do $$
begin
    assert home_display.save_board(current_setting('test.home')::uuid, 'ambient', '{"widgets":[]}', 1) = 2;
end
$$;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000003';
do $$
declare home uuid := current_setting('test.home')::uuid;
begin
    assert (select count(*) from home_display.households) = 2;
    begin
        perform home_display.save_board(home, 'ambient', '{}', 1);
        raise exception 'Stale update succeeded';
    exception when serialization_failure then null; end;
    assert home_display.save_board(home, 'ambient', '{"widgets":[{"type":"clock","size":"F"}]}', 2) = 3;
    begin
        perform home_display.save_board(current_setting('test.other')::uuid, 'ambient', '{}', 1);
        raise exception 'Viewer membership inherited edit rights from another household';
    exception when insufficient_privilege then null; end;
end
$$;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000004';
do $$
begin
    assert (select count(*) from home_display.boards) = 1;
    assert (select revision from home_display.boards) = 3;
    begin
        update home_display.memberships set role = 'owner';
        raise exception 'Role escalation succeeded';
    exception when insufficient_privilege then null; end;
    begin
        update home_display.boards set layout = '{}';
        raise exception 'Direct board write succeeded';
    exception when insufficient_privilege then null; end;
    begin
        update home_display.households set region = 'US';
        raise exception 'Direct placement update succeeded';
    exception when insufficient_privilege then null; end;
end
$$;

reset role;
delete from home_display.memberships
  where household_id = current_setting('test.home')::uuid
  and user_id = '00000000-0000-4000-8000-000000000004';
set role authenticated;
do $$
begin
    assert (select count(*) from home_display.households) = 0;
    assert (select count(*) from home_display.boards) = 0;
end
$$;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000099';
do $$
begin
    begin
        perform home_display.create_household('Unknown Auth user', current_setting('test.region'));
        raise exception 'Unregistered auth user created household';
    exception when foreign_key_violation then null; end;
end
$$;
set role anon;
do $$
begin
    begin
        perform home_display.create_household('Anonymous', current_setting('test.region'));
        raise exception 'Anonymous creation succeeded';
    exception when insufficient_privilege then null; end;
end
$$;
reset role;
do $$
begin
    assert (select count(*) from home_display.households) = 2;
end
$$;
