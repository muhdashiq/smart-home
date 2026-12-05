begin;

-- Store a sequence per household; broadcast only its number. The trusted
-- settings/board RPC remains the source of all values and current permissions.
create table home_display.operator_revisions (
    household_id uuid primary key references home_display.households(id) on delete cascade,
    revision bigint not null
);
alter table home_display.operator_revisions enable row level security;
revoke all on home_display.operator_revisions from public, anon, authenticated, service_role;

create policy home_display_operator_receive on realtime.messages for select to authenticated
using (
    extension = 'broadcast' and exists (
        select from home_display.memberships m
        where m.user_id = (select auth.uid()) and m.role in ('owner','admin')
          and 'home-display:operators:' || m.household_id::text = (select realtime.topic())
    )
);

create function home_display.signal_operator_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    home uuid;
    version bigint;
begin
    if tg_table_name = 'households' then home := new.id;
    elsif tg_op = 'DELETE' then home := old.household_id;
    else home := new.household_id;
    end if;
    insert into home_display.operator_revisions as r (household_id, revision)
        select id, 1 from home_display.households where id = home
        on conflict (household_id) do update set revision = r.revision + 1
        returning revision into version;
    if found then
        perform realtime.send(jsonb_build_object('revision', version), 'invalidate',
            'home-display:operators:' || home::text, true);
    end if;
    return null;
end $$;
revoke all on function home_display.signal_operator_change() from public, anon, authenticated, service_role;

create trigger signal_display_change after insert or update or delete on home_display.displays
for each row execute function home_display.signal_operator_change();
create trigger signal_board_change after insert or update or delete on home_display.boards
for each row execute function home_display.signal_operator_change();
create trigger signal_operator_membership after insert or update or delete on home_display.memberships
for each row execute function home_display.signal_operator_change();
create trigger signal_default_theme after update of default_theme on home_display.households
for each row when (old.default_theme is distinct from new.default_theme)
execute function home_display.signal_operator_change();
commit;
