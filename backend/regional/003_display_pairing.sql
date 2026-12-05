begin;

create table home_display.display_pairings (
    id uuid primary key default gen_random_uuid(),
    request_id uuid not null unique,
    short_code text not null unique,
    proof_hash bytea not null,
    token_hash bytea not null,
    expires_at timestamptz not null,
    claimed_by uuid
);
create index display_pairing_expiry on home_display.display_pairings(expires_at);

alter table home_display.households add column default_theme text not null default 'daylight'
    check (default_theme in ('daylight','midnight','garden'));

create table home_display.displays (
    id uuid primary key,
    household_id uuid not null,
    board_id text not null,
    name text not null,
    theme_override text check (theme_override in ('daylight','midnight','garden')),
    settings_revision bigint not null default 1,
    token_hash bytea not null,
    expires_at timestamptz not null,
    foreign key (household_id, board_id) references home_display.boards(household_id, id) on delete cascade
);
create index displays_household on home_display.displays(household_id);
create table home_display.code_lookups (
    user_id uuid primary key references auth.users(id) on delete cascade,
    started_at timestamptz not null,
    attempts integer not null
);

alter table home_display.display_pairings enable row level security;
alter table home_display.displays enable row level security;
alter table home_display.code_lookups enable row level security;
revoke all on home_display.display_pairings, home_display.displays, home_display.code_lookups
    from public, anon, authenticated, service_role;

-- The device generates two distinct 32-byte random secrets before its first request.
-- Retrying a lost response reuses those secrets and the same request ID.
create function home_display.start_display_pairing(request_id uuid, proof text, device_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    pairing home_display.display_pairings;
    random_bytes bytea;
    code text;
    alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
begin
    if $1 is null or $2 is null or $3 is null or $2 !~ '^[0-9a-f]{64}$'
       or $3 !~ '^[0-9a-f]{64}$' or $2 = $3 then
        raise invalid_parameter_value using message = 'Invalid pairing request';
    end if;
    delete from home_display.display_pairings where expires_at <= clock_timestamp();
    for attempt in 1..8 loop
        select p.* into pairing from home_display.display_pairings p where p.request_id = $1;
        if found then
            if pairing.proof_hash <> sha256(decode($2, 'hex')) or pairing.token_hash <> sha256(decode($3, 'hex')) then
                raise insufficient_privilege using message = 'Pairing unavailable';
            end if;
            exit;
        end if;
        random_bytes := uuid_send(gen_random_uuid());
        select string_agg(substr(alphabet, (get_byte(random_bytes, i) & 31) + 1, 1), '' order by i)
        into code from generate_series(0, 5) i;
        insert into home_display.display_pairings(request_id, short_code, proof_hash, token_hash, expires_at)
          values ($1, code, sha256(decode($2, 'hex')), sha256(decode($3, 'hex')), clock_timestamp() + interval '10 minutes')
          on conflict do nothing returning * into pairing;
        if found then exit; end if;
    end loop;
    if pairing.id is null then raise exception 'Pairing service busy'; end if;
    return jsonb_build_object('id', pairing.id, 'shortCode', pairing.short_code, 'expiresAt', pairing.expires_at);
end $$;

-- Six-character discovery is limited per authenticated operator. Invalid lookups
-- return null so the attempt count commits. The high-entropy QR ID skips discovery.
create function home_display.resolve_display_code(target_household uuid, pair_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
    caller uuid := auth.uid();
    attempts_used integer;
    challenge uuid;
begin
    if coalesce(home_display.my_role($1) in ('owner', 'admin'), false) is false then
        raise insufficient_privilege using message = 'Display setup requires an owner or admin';
    end if;
    insert into home_display.code_lookups as l values (caller, clock_timestamp(), 1)
      on conflict(user_id) do update set
        attempts = case when l.started_at <= clock_timestamp() - interval '10 minutes' then 1 else least(21, l.attempts + 1) end,
        started_at = case when l.started_at <= clock_timestamp() - interval '10 minutes' then clock_timestamp() else l.started_at end
      returning attempts into attempts_used;
    if attempts_used > 20 then return null; end if;
    select p.id into challenge from home_display.display_pairings p
    where p.short_code = upper(trim($2)) and p.expires_at > clock_timestamp() and p.claimed_by is null;
    return challenge;
end $$;

create function home_display.claim_display(target_household uuid, challenge_id uuid, target_board text, display_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
    pairing home_display.display_pairings;
    caller uuid := auth.uid();
begin
    perform 1 from home_display.memberships m where m.household_id = $1 and m.user_id = caller
      and m.role in ('owner', 'admin') for share;
    if not found then raise insufficient_privilege using message = 'Display setup requires an owner or admin'; end if;
    if $4 is null or length(trim($4)) not between 1 and 60 then
        raise invalid_parameter_value using message = 'Display name must have 1 to 60 characters';
    end if;
    select p.* into pairing from home_display.display_pairings p where p.id = $2 for update;
    if not found or pairing.expires_at <= clock_timestamp() then
        raise invalid_parameter_value using message = 'Pairing unavailable';
    end if;
    if pairing.claimed_by is not null then
        if pairing.claimed_by = caller and exists(select from home_display.displays d
          where d.id = $2 and d.household_id = $1 and d.board_id = $3 and d.name = trim($4)) then
            return pairing.id;
        end if;
        raise invalid_parameter_value using message = 'Pairing unavailable';
    end if;
    insert into home_display.displays(id, household_id, board_id, name, token_hash, expires_at)
    values (pairing.id, $1, $3, trim($4), pairing.token_hash, clock_timestamp() + interval '365 days');
    update home_display.display_pairings set claimed_by = caller where id = $2;
    return pairing.id;
end $$;

create function home_display.poll_display_pairing(challenge_id uuid, proof text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    pairing home_display.display_pairings;
begin
    if $2 ~ '^[0-9a-f]{64}$' then
        select p.* into pairing from home_display.display_pairings p
        where p.id = $1 and p.proof_hash = sha256(decode($2, 'hex')) and p.expires_at > clock_timestamp();
    end if;
    if pairing.id is null then raise insufficient_privilege using message = 'Pairing unavailable'; end if;
    if pairing.claimed_by is null then return jsonb_build_object('paired', false); end if;
    if not exists(select from home_display.displays d where d.id = pairing.id and d.expires_at > clock_timestamp()) then
        raise insufficient_privilege using message = 'Pairing unavailable';
    end if;
    return jsonb_build_object('paired', true, 'deviceId', pairing.id);
end $$;

-- M1 exposes trusted layout geometry and allowlisted Clock configuration only.
-- Arbitrary board JSON (including source bindings or member-private fields) stays in storage.
create function home_display.display_board_snapshot(device_id uuid, device_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    board home_display.boards;
    definition home_display.layout_catalog;
    clocks jsonb;
    device home_display.displays;
    default_theme text;
begin
    if $2 ~ '^[0-9a-f]{64}$' then
        select d.* into device from home_display.displays d
        where d.id = $1 and d.token_hash = sha256(decode($2, 'hex')) and d.expires_at > clock_timestamp() for share;
    end if;
    if device.id is null then raise insufficient_privilege using message = 'Display unavailable'; end if;
    select b.* into strict board from home_display.boards b where b.household_id = device.household_id and b.id = device.board_id;
    select h.default_theme into default_theme from home_display.households h where h.id = device.household_id;
    select c.* into definition from home_display.layout_catalog c where c.id = board.layout_id;
    -- Resolve the original fill's slot before filtering other types. Only the
    -- catalog can supply a named slot. Freeform boards get a generated source index.
    with widgets as (
        select widget, ordinal
        from jsonb_array_elements(case when jsonb_typeof(board.layout->'widgets') = 'array'
            then board.layout->'widgets' else '[]'::jsonb end) with ordinality as w(widget, ordinal)
    ), placed as (
        select w.widget, w.ordinal,
               case when definition.id is null then 'slot-' || w.ordinal else slot->>'id' end as slot_id
        from widgets w
        left join jsonb_array_elements(coalesce(definition.slots, '[]'::jsonb)) with ordinality as slots(slot, position)
          on (case when w.widget ? 'slotId' then w.widget->>'slotId' = slot->>'id' else w.ordinal = position end)
          and w.widget->>'size' = slot->>'size'
    ), fills as (
        select placed.*, count(*) over (partition by slot_id) as occupants from placed
    )
    select coalesce(jsonb_agg(jsonb_build_object(
        'type', 'clock', 'size', widget->>'size', 'slotId', slot_id,
        'settings', jsonb_strip_nulls(jsonb_build_object(
            'format', case when widget#>>'{settings,format}' in ('12-hour', '24-hour', 'Display setting') then widget#>>'{settings,format}' end,
            'mode', case when widget#>>'{settings,mode}' in ('Digital','Analog','Word','Flip') then widget#>>'{settings,mode}' end,
            'showSeconds', case when jsonb_typeof(widget#>'{settings,showSeconds}') = 'boolean' then widget#>'{settings,showSeconds}' end
        ))) order by ordinal), '[]'::jsonb) into clocks
    from fills where slot_id is not null and occupants = 1 and widget->>'type' = 'clock'
        and coalesce(widget->>'visibility','shared') = 'shared' and widget->>'size' in ('S','M','L','W','F');
    return jsonb_build_object('deviceId', $1, 'displayName', device.name, 'theme', coalesce(device.theme_override, default_theme),
      'themeSource', case when device.theme_override is null then 'household' else 'display' end,
      'settingsRevision', device.settings_revision, 'boardId', board.id, 'revision', board.revision,
      'layoutId', definition.id, 'orientation', definition.orientation, 'slots', definition.slots, 'widgets', clocks);
end $$;

create function home_display.revoke_display(target_household uuid, device_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
    perform 1 from home_display.memberships m where m.household_id = $1 and m.user_id = auth.uid()
        and m.role in ('owner', 'admin') for share;
    if not found then raise insufficient_privilege using message = 'Removal requires an owner or admin'; end if;
    -- Serializes revocation with any pending claim retry.
    perform 1 from home_display.display_pairings p where p.id = $2 for update;
    delete from home_display.displays d where d.id = $2 and d.household_id = $1;
end $$;

revoke all on function home_display.start_display_pairing(uuid,text,text), home_display.poll_display_pairing(uuid,text),
    home_display.display_board_snapshot(uuid,text), home_display.resolve_display_code(uuid,text),
    home_display.claim_display(uuid,uuid,text,text), home_display.revoke_display(uuid,uuid)
    from public, anon, authenticated, service_role;
grant usage on schema home_display to service_role;
grant execute on function home_display.start_display_pairing(uuid,text,text),
    home_display.poll_display_pairing(uuid,text), home_display.display_board_snapshot(uuid,text) to service_role;
grant execute on function home_display.resolve_display_code(uuid,text), home_display.claim_display(uuid,uuid,text,text),
    home_display.revoke_display(uuid,uuid) to authenticated;
commit;
