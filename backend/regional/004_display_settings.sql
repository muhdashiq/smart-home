begin;

-- Return only display-management fields; device credentials remain private.
create function home_display.list_display_settings(target_household uuid)
returns table (device_id uuid, display_name text, theme text, theme_source text,
               household_theme text, settings_revision bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
    if coalesce(home_display.my_role($1) in ('owner', 'admin'), false) is false then
        raise insufficient_privilege using message = 'Display settings require an owner or admin';
    end if;
    return query select d.id, d.name, coalesce(d.theme_override, h.default_theme),
        case when d.theme_override is null then 'household'::text else 'display'::text end,
        h.default_theme, d.settings_revision
    from home_display.displays d join home_display.households h on h.id = d.household_id
    where d.household_id = $1 and d.expires_at > now()
    order by d.name, d.id;
end $$;

create function home_display.set_display_settings(target_household uuid, device_id uuid,
    display_name text, theme_override text, expected_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare saved bigint;
begin
    perform 1 from home_display.memberships m
      where m.household_id = $1 and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin') for share;
    if not found then raise insufficient_privilege using message = 'Display settings require an owner or admin'; end if;
    if $3 is null or length(trim($3)) not between 1 and 60 then
        raise invalid_parameter_value using message = 'Display name must have 1 to 60 characters';
    end if;
    if $4 is not null and $4 not in ('daylight', 'midnight', 'garden') then
        raise invalid_parameter_value using message = 'Unknown foundation theme';
    end if;
    update home_display.displays d
      set name = trim($3), theme_override = $4, settings_revision = d.settings_revision + 1
      where d.household_id = $1 and d.id = $2 and d.expires_at > now()
        and d.settings_revision = $5 returning d.settings_revision into saved;
    if saved is null then
        raise serialization_failure using message = 'Display changed or was removed; reload its settings';
    end if;
    return saved;
end $$;

revoke all on function home_display.list_display_settings(uuid),
    home_display.set_display_settings(uuid,uuid,text,text,bigint) from public, anon, authenticated, service_role;
grant execute on function home_display.list_display_settings(uuid),
    home_display.set_display_settings(uuid,uuid,text,text,bigint) to authenticated;
commit;
