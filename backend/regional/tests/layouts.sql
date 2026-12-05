begin;
set local role authenticated;
do $$
declare
    layout record;
    slot record;
    occupied integer[];
    wide integer;
    high integer;
    cols integer;
    rows integer;
    x integer;
    y integer;
    cell integer;
begin
    assert (select count(*) from home_display.layout_catalog where suggested_for is null) = 16;
    assert (select count(distinct suggested_for) from home_display.layout_catalog) = 10;
    for layout in select * from home_display.layout_catalog loop
        cols := case layout.orientation when 'portrait' then 6 else 12 end;
        rows := case layout.orientation when 'portrait' then 10 else 6 end;
        occupied := '{}';
        for slot in select * from jsonb_to_recordset(layout.slots) as s(id text, size text, col int, row int) loop
            wide := case slot.size when 'S' then 2 when 'M' then 4 when 'L' then 4
                when 'W' then least(cols, 8) when 'XL' then least(cols, 8) when 'F' then cols end;
            high := case slot.size when 'S' then 2 when 'M' then 2 when 'W' then 2
                when 'L' then 4 when 'XL' then 4 when 'F' then rows end;
            assert wide is not null and high is not null;
            assert slot.col > 0 and slot.col % 2 = 1 and slot.col + wide - 1 <= cols;
            assert slot.row > 0 and slot.row % 2 = 1 and slot.row + high - 1 <= rows;
            for x in slot.col..slot.col + wide - 1 loop
                for y in slot.row..slot.row + high - 1 loop
                    cell := x + (y - 1) * cols;
                    assert not (cell = any(occupied)), 'Overlap in ' || layout.id;
                    occupied := array_append(occupied, cell);
                end loop;
            end loop;
        end loop;
        assert cardinality(occupied) = cols * rows, 'Built-in does not cover ' || layout.id;
    end loop;
    assert not has_table_privilege('authenticated', 'home_display.layout_catalog', 'UPDATE');
    assert not has_table_privilege('anon', 'home_display.layout_catalog', 'SELECT');
end $$;
rollback;
