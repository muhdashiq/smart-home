-- B4. Built-in layout definitions are read-only for application roles.
begin;
create table home_display.layout_catalog (
    id text primary key,
    name text not null,
    orientation text not null check (orientation in ('landscape', 'portrait')),
    suggested_for text unique references home_display.layout_catalog(id),
    slots jsonb not null check (jsonb_typeof(slots) = 'array')
);
alter table home_display.layout_catalog enable row level security;
revoke all on home_display.layout_catalog from public, anon, authenticated;
grant select on home_display.layout_catalog to authenticated;
create policy builtin_layout_read on home_display.layout_catalog for select to authenticated using (true);

-- Each tuple is [standard size, column, row] with a one-based origin.
-- Instance/slot IDs stay stable when a household saves its fills separately.
with templates(id, name, orientation, suggested_for, blocks) as (values
    ('family-hub', 'Family hub', 'landscape', null, '[["M",1,1],["M",5,1],["S",9,1],["S",11,1],["XL",1,3],["L",9,3]]'::jsonb),
    ('kitchen', 'Kitchen', 'landscape', null, '[["L",1,1],["L",5,1],["L",9,1],["W",1,5],["M",9,5]]'::jsonb),
    ('morning-brief', 'Morning brief', 'landscape', null, '[["W",1,1],["M",9,1],["L",1,3],["L",5,3],["L",9,3]]'::jsonb),
    ('big-picture', 'Big picture', 'landscape', null, '[["XL",1,1],["M",9,1],["M",9,3],["S",1,5],["S",3,5],["S",5,5],["S",7,5],["S",9,5],["S",11,5]]'::jsonb),
    ('per-person', 'Per person', 'landscape', null, '[["L",1,1],["M",1,5],["L",5,1],["M",5,5],["L",9,1],["M",9,5]]'::jsonb),
    ('strips', 'Strips', 'landscape', null, '[["W",1,1],["M",9,1],["W",1,3],["M",9,3],["W",1,5],["M",9,5]]'::jsonb),
    ('tiles', 'Tiles', 'landscape', null, '[["S",1,1],["S",3,1],["S",5,1],["S",7,1],["S",9,1],["S",11,1],["S",1,3],["S",3,3],["S",5,3],["S",7,3],["S",9,3],["S",11,3],["W",1,5],["M",9,5]]'::jsonb),
    ('photo-essentials', 'Photo and essentials', 'landscape', null, '[["XL",1,1],["L",9,1],["S",1,5],["S",3,5],["S",5,5],["S",7,5],["S",9,5],["S",11,5]]'::jsonb),
    ('study', 'Study', 'landscape', null, '[["L",1,1],["XL",5,1],["W",1,5],["M",9,5]]'::jsonb),
    ('ambient', 'Ambient', 'landscape', null, '[["F",1,1]]'::jsonb),
    ('hallway', 'Hallway', 'portrait', null, '[["M",1,1],["S",5,1],["L",1,3],["S",5,3],["S",5,5],["XL",1,7]]'::jsonb),
    ('fridge-door', 'Fridge door', 'portrait', null, '[["W",1,1],["XL",1,3],["XL",1,7]]'::jsonb),
    ('kids-room', 'Kids’ room', 'portrait', null, '[["W",1,1],["W",1,3],["XL",1,5],["W",1,9]]'::jsonb),
    ('desk', 'Desk', 'portrait', null, '[["L",1,1],["S",5,1],["S",5,3],["L",1,5],["S",5,5],["S",5,7],["W",1,9]]'::jsonb),
    ('status-wall', 'Status wall', 'portrait', null, '[["S",1,1],["S",3,1],["S",5,1],["S",1,3],["S",3,3],["S",5,3],["S",1,5],["S",3,5],["S",5,5],["S",1,7],["S",3,7],["S",5,7],["S",1,9],["S",3,9],["S",5,9]]'::jsonb),
    ('ambient-portrait', 'Ambient', 'portrait', null, '[["F",1,1]]'::jsonb),
    ('family-hub-adaptation', 'Family hub', 'portrait', 'family-hub', '[["M",1,1],["S",5,1],["M",1,3],["S",5,3],["XL",1,5],["W",1,9]]'::jsonb),
    ('kitchen-adaptation', 'Kitchen', 'portrait', 'kitchen', '[["M",1,1],["S",5,1],["XL",1,3],["L",1,7],["S",5,7],["S",5,9]]'::jsonb),
    ('morning-brief-adaptation', 'Morning brief', 'portrait', 'morning-brief', '[["W",1,1],["M",1,3],["S",5,3],["L",1,5],["S",5,5],["S",5,7],["W",1,9]]'::jsonb),
    ('big-picture-adaptation', 'Big picture', 'portrait', 'big-picture', '[["XL",1,1],["M",1,5],["S",5,5],["S",1,7],["S",3,7],["S",5,7],["S",1,9],["S",3,9],["S",5,9]]'::jsonb),
    ('per-person-adaptation', 'Per person', 'portrait', 'per-person', '[["M",1,1],["S",5,1],["W",1,3],["W",1,5],["W",1,7],["W",1,9]]'::jsonb),
    ('strips-adaptation', 'Strips', 'portrait', 'strips', '[["W",1,1],["W",1,3],["W",1,5],["M",1,7],["S",5,7],["M",1,9],["S",5,9]]'::jsonb),
    ('tiles-adaptation', 'Tiles', 'portrait', 'tiles', '[["W",1,1],["S",1,3],["S",3,3],["S",5,3],["S",1,5],["S",3,5],["S",5,5],["S",1,7],["S",3,7],["S",5,7],["S",1,9],["S",3,9],["S",5,9]]'::jsonb),
    ('photo-essentials-adaptation', 'Photo and essentials', 'portrait', 'photo-essentials', '[["XL",1,1],["L",1,5],["S",5,5],["S",5,7],["S",1,9],["S",3,9],["S",5,9]]'::jsonb),
    ('study-adaptation', 'Study', 'portrait', 'study', '[["XL",1,1],["L",1,5],["S",5,5],["S",5,7],["W",1,9]]'::jsonb),
    ('ambient-adaptation', 'Ambient', 'portrait', 'ambient', '[["F",1,1]]'::jsonb)
)
insert into home_display.layout_catalog (id, name, orientation, suggested_for, slots)
select id, name, orientation, suggested_for,
       (select jsonb_agg(jsonb_build_object(
           'id', 'slot-' || ordinal, 'size', block->>0, 'col', (block->>1)::integer, 'row', (block->>2)::integer
       ) order by ordinal)
        from jsonb_array_elements(blocks) with ordinality as slots(block, ordinal))
from templates;

-- Existing freeform boards omit layoutId. A named template must exist.
alter table home_display.boards add column layout_id text
    generated always as (layout->>'layoutId') stored references home_display.layout_catalog(id);
commit;
