# Regional household and board storage pilot

Use one fresh Supabase project in each chosen deployment region. The same migration runs in both. Each project owns its Auth users, households, memberships and boards. A user's identity comes from the project's authenticated JWT and must already exist in that project's `auth.users`. A member can belong to multiple households in one project. Cross-region sign-in and account discovery require a routing design and managed-provider testing before rollout.

## Initialize a pilot project

1. As the migration administrator apply `001_households.sql`, `002_layouts.sql`, `003_display_pairing.sql` and `004_display_settings.sql` once in that order. The Supabase CLI migration directory links to these files.
2. Set the deployment location once, substituting `US` in the US project. Only the migration administrator can change this table.

   ```sql
   insert into home_display.project_region (region) values ('EU');
   ```

3. Add `home_display` to the project's Data API exposed schemas to enable the API below. The migration grants authenticated callers read access under row-level policies and execute access to scoped operations. Keep administrative credentials server-side.

The database rejects household creation requests routed to the wrong project. Region identifiers represent the deployment choice. Verifying placement of backups, Auth, logs and realtime processing is a separate managed-service check.

## Authenticated Companion API

After signing in with the appropriate regional client, choose the custom schema. The caller supplies its chosen region and never supplies its own role or user ID.

```js
const api = supabase.schema('home_display');
const { data: householdId, error } = await api.rpc('create_household', {
  name: 'Kitchen household',
  region: 'EU',
});
if (error) throw error;

const board = { id: 'ambient', widgets: [{ type: 'clock', size: 'F' }] };
const save = await api.rpc('save_board', {
  target_household: householdId,
  board_id: board.id,
  board_layout: board,
  expected_revision: 0,
});
if (save.error) throw save.error;
```

Read `households` to list memberships' households and `boards` filtered by `household_id` to load layouts and their revisions. A save returns the new revision. Use that revision on the next edit. On SQLSTATE `40001`, reload the current board and reconcile the pending changes before retrying. Legacy string board IDs can coexist in different households. Layout JSON carries the saved board and widget configuration validated by the editor. This endpoint stores board configuration only; the display service supplies eligible content separately.

Creating a household creates its owner membership in the same transaction. Owners, admins and members may edit boards. Viewers may read them. Membership additions and role changes currently require trusted administration. Invite acceptance, owner transfer and external provider credentials require their respective product flows. The [regional display API](DISPLAY-API.md) enrolls a display and supplies its filtered snapshot through the trusted device gateway. Existing SQLite/Worker households continue to use the current backend.

## Run the disposable database tests

CI creates separate PostgreSQL 17 services for EU and US. The test-only Auth fixture supplies the managed user-table and caller-ID interface on stock PostgreSQL. Run the following with an empty disposable database, setting the usual `PGHOST`, `PGDATABASE`, `PGUSER` and authentication for a migration administrator. Repeat with a second empty database and `test.region=US`.

```sh
PGOPTIONS='-c test.region=EU' psql -X -v ON_ERROR_STOP=1 \
  -f backend/regional/tests/auth-fixture.sql \
  -f backend/regional/001_households.sql \
  -f backend/regional/002_layouts.sql \
  -f backend/regional/003_display_pairing.sql \
  -f backend/regional/004_display_settings.sql \
  -f backend/regional/tests/access.sql \
  -f backend/regional/tests/layouts.sql \
  -f backend/regional/tests/display-pairing.sql \
  -f backend/regional/tests/display-settings.sql
```

The fixture exercises region mismatch and rollback, mapping to an Auth user, membership in two households with differing roles, all four board permission levels, anonymous and cross-tenant isolation, membership removal, duplicate board creation and stale updates. A production Supabase project already supplies the Auth schema and roles. Apply the four migrations and region initialization there.

### Email session integration

The email-session CI job starts disposable Supabase Auth, its API gateway, PostgREST and PostgreSQL using the Supabase CLI. It applies the migration and uses synthetic email addresses with local confirmation disabled. The check signs up two accounts, signs in via password, calls the household RPC with an issued JWT, refreshes that session, checks anonymous/outsider isolation and verifies that a wrong-region write fails. Production email delivery, consent with external OAuth providers and physical region placement require managed-project verification. Configuration lives in `supabase/config.toml`; the Node probe is restricted to loopback.

### Display settings and API discovery

A regional owner or admin calls `list_display_settings(target_household)` for device names, effective themes, source labels, household default themes and per-device settings revisions. To rename or override a theme, call `set_display_settings(target_household, device_id, display_name, theme_override, expected_revision)`. Use `daylight`, `midnight` or `garden`, or pass JSON null to inherit the household value. Settings changes and board saves have independent revisions. Reload after a stale settings write. A device's next authorized snapshot carries its updated display name, effective theme, theme source and settings revision. Editing regional household or room defaults has its own later product flow.

Retrieve the project's generated OpenAPI description using `GET /rest/v1/` with `Accept: application/openapi+json`, `Accept-Profile: home_display`, the publishable project API key in `apikey` and the signed-in user's bearer token. The disposable email session job checks the description for `/rpc/create_household`, `/rpc/save_board` and `/layout_catalog`. The role determines which operations PostgREST exposes.
