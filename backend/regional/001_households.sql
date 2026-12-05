-- Apply once to a fresh regional project, as its migration administrator.
begin;

create schema home_display;
revoke all on schema home_display from public;
grant usage on schema home_display to authenticated;

create type home_display.member_role as enum ('owner', 'admin', 'member', 'viewer');

-- The deployment administrator configures exactly one region per project.
create table home_display.project_region (
    singleton boolean primary key default true check (singleton),
    region text not null unique check (region in ('EU', 'US'))
);
create table home_display.households (
    id uuid primary key default gen_random_uuid(),
    region text not null references home_display.project_region (region),
    name text not null check (length(trim(name)) > 0)
);
create table home_display.memberships (
    household_id uuid not null references home_display.households on delete cascade,
    user_id uuid not null references auth.users (id),
    role home_display.member_role not null,
    primary key (household_id, user_id)
);
create unique index memberships_one_owner on home_display.memberships (household_id)
    where role = 'owner';
create index memberships_user on home_display.memberships (user_id, household_id);

-- IDs are scoped to their household so existing board IDs can be retained.
create table home_display.boards (
    household_id uuid not null references home_display.households on delete cascade,
    id text not null check (length(id) > 0),
    layout jsonb not null check (jsonb_typeof(layout) = 'object'),
    revision bigint not null default 1,
    primary key (household_id, id)
);

-- Some hosted projects apply broad default privileges to new objects.
revoke all on all tables in schema home_display from public, anon, authenticated;
alter table home_display.households enable row level security;
alter table home_display.memberships enable row level security;
alter table home_display.boards enable row level security;
alter table home_display.project_region enable row level security;

-- Bypass membership RLS only for this lookup, which can return solely the
-- caller's own role. This avoids recursive membership policies.
create function home_display.my_role(target uuid) returns home_display.member_role
language sql stable security definer set search_path = '' as $$
    select m.role from home_display.memberships m
    where m.household_id = target and m.user_id = (select auth.uid())
$$;

create policy household_member_read on home_display.households for select to authenticated
    using (home_display.my_role(id) is not null);
create policy membership_read on home_display.memberships for select to authenticated
    using (home_display.my_role(household_id) is not null);
create policy board_read on home_display.boards for select to authenticated
    using (home_display.my_role(household_id) is not null);

-- The foreign key enforces the requested region even if a client is misrouted.
-- Both writes roll back if enrollment fails, including if the auth user is gone.
create function home_display.create_household(name text, region text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
    member_id uuid := auth.uid();
    new_id uuid;
begin
    if member_id is null then
        raise insufficient_privilege using message = 'Sign in to create a household';
    end if;
    insert into home_display.households (name, region) values ($1, $2) returning id into new_id;
    insert into home_display.memberships values (new_id, member_id, 'owner');
    return new_id;
end
$$;

-- Create with expected_revision = 0. Competing changes are reported as
-- serialization_failure (40001), allowing the caller to reload the board.
create function home_display.save_board(
    target_household uuid, board_id text, board_layout jsonb, expected_revision bigint
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
    saved_revision bigint;
begin
    perform 1 from home_display.memberships
      where household_id = target_household and user_id = (select auth.uid())
        and role in ('owner', 'admin', 'member') for share;
    if not found then
        raise insufficient_privilege using message = 'Board editing requires household membership with edit access';
    end if;
    if expected_revision = 0 then
        insert into home_display.boards (household_id, id, layout)
          values (target_household, board_id, board_layout)
          on conflict do nothing returning revision into saved_revision;
    else
        update home_display.boards set layout = board_layout, revision = revision + 1
          where household_id = target_household and id = board_id and revision = expected_revision
          returning revision into saved_revision;
    end if;
    if saved_revision is null then
        raise serialization_failure using message = 'Board revision changed; reload before saving';
    end if;
    return saved_revision;
end
$$;

revoke all on all functions in schema home_display from public, anon, authenticated;
grant execute on function home_display.my_role(uuid),
    home_display.create_household(text, text),
    home_display.save_board(uuid, text, jsonb, bigint) to authenticated;
grant select on home_display.households, home_display.memberships, home_display.boards to authenticated;
commit;
