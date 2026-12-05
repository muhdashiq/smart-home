# Screen and widget platform

## Edit a paired board

Open **Displays**, choose a device, then tap its board. On a slot board, choose a block to edit its widget. On Family hub, tap a tile to change its size or style, drag to reposition it, or choose a position in its settings when available. For World clock, open **Widget settings** to change cities, time format, seconds, icons and accent. Tap **Save** in the clock sheet and **Done** in the board editor to publish. **Cancel** discards the board draft.

## Build a board

Open **Companion → Displays → Board layouts** and choose **Edit display** on a profile. A profile holds the boards and settings used by its assigned displays. Family hub is available on every profile. Open **Choose layouts** to add a board to its rotation.

**Choose layouts** opens ten landscape and six portrait starting layouts. Select several to add them to the rotation together. Landscape layouts include an editable portrait adaptation. Select a block, choose a compatible widget or use **Suggested fill**. Suggested fill fills empty blocks and initializes an empty companion orientation. **Build custom layout** starts a blank canvas in the chosen orientation. In **Layout builder** place blocks on free cells, remove them, or split and merge adjacent empty blocks with matching dimensions. **Undo** restores the previous arrangement. The display uses its populated orientation when available.

The widget library includes Discover, Categories, Collections, Installed and Updates. Select a size or search for a name, use, or source. Categories include the handoff catalog and its planned packages. **Install in this profile** records the available version. Used widgets appear under Installed, and a placed package remains available until its placements are removed. In the board editor, library changes take effect with **Save display**. For direct access, open **Household → Widget library**, select a board profile and choose **Browse widgets**. Installs in this screen save immediately. **Choose a board** lists compatible destinations, including empty named blocks.

Select an empty block and open **Choose widget**. The library offers packages that fit that block. Select a filled block to replace its widget or change its settings. For To-do, **Task account** selects the feed for that instance. Switch between **landscape** and **portrait** to edit each composition.

**Preview draft** renders sample data at the selected target size. Return to the editor to change a widget or its placement. **Cancel** discards edits. **Save display** updates the profile. The boards checked in **Boards in rotation** appear on the display in the listed order.

The standard grid uses 12 columns and 6 rows in landscape, and 6 columns and 10 rows in portrait. In landscape the standard widget sizes are S (2 × 2), M (4 × 2), L (4 × 4), W (8 × 2), XL (8 × 4) and F (12 × 6). The editor checks capacity in both orientations. A profile supports up to 12 custom boards. A named or custom slot layout holds up to 18 landscape and 15 portrait blocks.

| Widget | Content and settings | Supported sizes |
| --- | --- | --- |
| Clock | Digital, analog, word or flip face. Choose a style, time format, additional city, seconds and date. | S, M, L, W, F, compact, wide |
| Calendar | Date, week, month or schedule from shared household events, with a 1–14 day agenda window. | Date S/M, week and month L/XL/F, schedule M/L/W/XL/F |
| List | Open display-enabled tasks from all shared lists or one selected list. Choose sorting, assignee labels and checklist style. | S, M, L, W, XL, F |
| Current weather | City, conditions, temperature, feels-like temperature and daily range, refreshed every 15, 30 or 60 minutes. | S–F, compact, wide |
| Weather forecast | Next four forecast hours and three upcoming daily ranges. | M, L, W, XL, F, wide, full |
| To-do | Incomplete household tasks due today or earlier, or active tasks from a connected Todoist account. | S–F, wide, compact |
| Photos | Household photo and caption. Advance every 10, 30 or 60 seconds. | S–F, wide, full, compact |
| Groceries | Open grocery items shared to this display. | S–F |
| Timers | Configurable timer with start and reset on touch-enabled displays. | S, M, XL, F |
| Note board | A short message authored in the board editor. | S, M, W, L |

The catalog describes 64 widgets. All 22 v1 entries can be placed on a board. World clock uses the Clock package with a city selection. Guest Wi-Fi uses the guest network configured by the operator for that paired display. Prayer times use a local timetable entered in widget settings. Festival countdowns support a manually supplied date for local observances.

The host applies the selected entry transition on mount. Photos also transition when the displayed photo changes. Reduced-motion preferences disable these effects. Household sync and device revocation keep their existing cadence independently of widget presentation. Weather uses the existing city cache and shows sample or stale status when appropriate. A display with multiple weather instances may make duplicate network requests.

## Connecting Todoist to a to-do widget

1. In **Companion → Household → Account → Todoist accounts**, enter a recognizable label such as Personal or Work and choose **Connect Todoist account**. On Todoist’s consent page, confirm the intended Todoist identity and grant read-only access. Repeat for another account.
2. Open **Companion → Displays → Board layouts**, edit a custom view and select **Task account** on each to-do widget. Save the profile. **Household tasks** preserves the existing due-today and overdue list. A connected account displays up to six active tasks from Todoist in the order its API returns, including undated tasks.
3. **Reconnect** renews authorization under the existing connection ID, so saved widget selections continue working. **Disconnect** removes Home Display’s stored credential. A widget still assigned to that ID shows a disconnected message on its next refresh. Select another account or household tasks to replace it. Provider-side grants can also be revoked in Todoist.

### Server configuration

Register a Todoist OAuth application and add the exact Planner redirect URL for each deployment, for example `https://home.example.org/planner`. For local testing use the same loopback hostname and port for Planner and the registered callback, for example `http://127.0.0.1:5173/planner`. Home Display requests `data:read` and uses an authorization code with PKCE. [Todoist OAuth documentation](https://developer.todoist.com/api/v1/#tag/Authorization)

Configure these three server secrets in the Worker bindings or the environment of the local Vite process. Restart the local process after changing its environment.

| Secret | Value |
| --- | --- |
| `TODOIST_CLIENT_ID` | Registered application’s client ID |
| `TODOIST_CLIENT_SECRET` | Registered application’s client secret |
| `WIDGET_TOKEN_KEY` | Base64 encoding of 32 random bytes, generated once per deployment, for example with `openssl rand -base64 32` |

Keep the encryption key available across restarts and backups. Replacing it requires reconnecting accounts. Credentials are encrypted with AES-GCM in the household Durable Object or the local household’s SQLite file. Displays receive task titles, dates and IDs through a separate endpoint. Connected tasks stay in memory until their next refresh or the widget unmounts. The display’s offline snapshot excludes these tasks. On the Worker, a paired display can retrieve a private feed only for a widget enabled on its assigned profile. The local development server requires an unlocked Planner session to retrieve private feeds.

## Contribution path available today

1. Copy `src/widgets/clock/` to `src/widgets/<type>/`. Choose a stable type such as `agenda`. Each package has a `manifest.json` and a `Widget.jsx` with a default React component export. Give the manifest a unique `publisher/widget` package ID, numeric major.minor.patch release and inclusive host API range. The current host API is 1.
2. Write a short, searchable `description` of the widget’s purpose and a `source` that names its data source. List supported sizes, transitions and refresh intervals in seconds, with the default first. Declare the capabilities the renderer uses. The host supplies screen time, clock format, widget instance and resolved settings. The `weather` capability adds the screen location and demo flag. The `tasks`, `sharedItems`, `events`, `people` and `photos` capabilities add the corresponding arrays to the renderer’s `board` prop. Use the supplied sample values in previews. These capabilities describe props for reviewed, bundled JavaScript.
3. Define optional boolean or choice settings with a label and default. A choice field declares an array of string `options` that includes its default. The clock’s **Show date** defaults to true. Planner builds the controls from the schema. Both the Worker and local server validate saved values. Give new settings defaults and retain supported sizes, intervals, transitions and keys until a migration has shipped.
4. Add one export to `src/widget-packages.js` using the directory name as its stable type. For an agenda package, use the line below. The catalog uses the manifest, and the browser build imports the default renderer from the matching directory. Keep this type stable because saved profiles reference it.

```js
export { default as agenda } from './widgets/agenda/manifest.json' with { type: 'json' };
```

5. Run the checks below. Select your widget at `/?widget-preview=1` to inspect every declared size with synthetic data. **Simulate first tile failing** exercises tile-level recovery. Clear the checkbox and choose **Retry widget**. In Planner, open a custom view and choose **Add widget** to search by purpose, inspect the sample, add two instances, change one instance’s settings and preview the draft before saving.

```sh
pnpm widget:check src/widgets/agenda/manifest.json
pnpm dev
```

Run `pnpm test` before submitting the package. The suite adds a temporary widget through this registration path and exercises discovery, configuration validation, sample rendering and playback. The release build checks registered package identities, host compatibility and renderer imports.

## Development plan

Each milestone below has a release decision. Start the connection and publisher work after agreeing on a first provider and who will operate the catalog.

| Milestone | Implementation and dependencies | Acceptance evidence |
| --- | --- | --- |
| 1. Validate screen composition | Exercise this release with a household editor. Create two screens, reuse a widget in different views, reorder rotation, and edit a profile while its display is open. Measure readability at actual viewing distance. | Reload preserves each screen independently. A paired TV receives the new configuration. A migrated profile shows its surviving Handoff boards or Family hub. Record any clipping by device and size. |
| 2. Stabilize the widget contract | Give each instance a stable ID and each package a publisher-qualified ID, version, supported host API range, configuration schema, data capabilities, sizes and transitions. Provide a local preview fixture and manifest validator that contributors can run without household data. | A contributor can build and preview a sample widget in every declared size. The host rejects incompatible versions, preserves old settings during upgrade, and contains renderer errors within one tile. |
| 3. Add household-owned connections | Start with one read-only task provider. Add **Connections → Connect account** in Planner, provider consent, a named connection and an instance-level connection picker. Store encrypted credentials server-side. Bind callbacks to the initiating session and household. Send only normalized display fields to the client. Support reconnect, rotate and disconnect. | Two widgets can select different accounts. Disconnecting one stops its refreshes and removes its private cached data on next sync. Expiry prompts the editor to reconnect. Test wrong-household access, provider denial and simultaneous token refresh. |
| 4. Schedule data independently of playback | Introduce a shared fetch coordinator keyed by provider, connection and settings. Persist next-due and last-success times. Add fixed intervals first, then time-zone-aware schedules if needed. Deduplicate concurrent requests, respect provider retry hints, back off on failures and expose freshness per widget. | Two screens sharing a connection reuse eligible results. Updates continue while views are hidden. With the network disconnected, displays show the last allowed snapshot and its age. Restarting during a refresh yields one consistent result. |
| 5. Publish third-party widgets | Ship a versioned SDK, example package, preview harness and publisher submission flow. Show identity, requested capabilities, sizes and sample output during install. Run third-party presentation in an isolated origin with a narrow message contract. Route private data through approved adapters. Pin installed versions and provide staged upgrade, withdrawal and rollback. | An external developer publishes a reviewed version without changing the host. A household installs it and chooses a published size. Revoking a capability blocks further access. A broken release can be rolled back while other widgets continue rendering. |
| 6. Pilot and release | Enable the catalog for a pilot household and one paired screen. Track refresh latency, failure count, last success and installed version without storing private payloads in logs. Expand after device and credential-lifecycle reviews pass. | Roll back the pilot to a known-good version, restore its saved layout, and verify offline recovery on the target TV and iPad. |

## Composition review results, 5 December 2026

The remaining composition acceptance work is a household editor walkthrough and a viewing-distance check on the physical iPad and Samsung TV with representative tasks and photos. The automated scenario is in `test/browser.mjs` and runs with `pnpm test`.

## Proposed review

| Review | Participants and exercise | Decision |
| --- | --- | --- |
| Product walkthrough, 30 minutes | A household editor and a designer build a kitchen view with clock and forecast, then a second view with tasks and photos. Change the photo cadence, disable a view and assign the profile to a device. Observe whether the editor distinguishes screen rotation from widget refresh. | Approve the composition model and wording, or record the specific interaction to revise. |
| Engineering and contributor review, 45 minutes | A frontend maintainer, backend maintainer and external developer trace one manifest through validation, installation, refresh and rendering. Review identity, schema evolution, update limits, fallback UI and older TV browser support. | Freeze the first SDK contract only after a contributor completes the sample using the documented interface. |
| Connection design review, 45 minutes | The provider integration owner and security reviewer trace consent, storage, data projection, revocation and offline copies for the first private provider. Agree on how long household data may remain visible on a disconnected screen. | Approve the credential model and retention policy before enabling private providers in the catalog. |
| Hardware acceptance, 30 minutes plus overnight run | QA tests the smallest iPad and target Samsung TV, using real photos, long task titles, the largest layout, reduced motion, sleep/wake and a network interruption. Run rotation overnight and inspect memory and request counts. | Ship to the pilot when all widgets remain readable, device actions work and reconnection restores fresh data. |

For the first walkthrough, use the local production build and a test household. Capture a short recording of creating a view, screenshots from the two target devices, and a list of decisions with owners. Independent publication and additional private providers are later milestones.
