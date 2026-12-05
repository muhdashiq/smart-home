# Home Display

Home Display has two web experiences. The display at `/` shows shared household boards on a TV or iPad. Companion at `/planner` pairs screens, manages content, and edits boards from a phone or desktop. The dedicated Prepare task and shopping app remains available at `/prepare/`.

## Try it on the TVs and iPad

Use Node.js 24 and pnpm.

```sh
pnpm install
pnpm build
pnpm preview
```

Open [http://mac-mini.local](http://mac-mini.local) in the Samsung Internet app on each TV and in Safari on the iPad. If a device cannot resolve `mac-mini.local`, use the Mac’s local network IP address shown by Vite. Keep the Mac and test devices on the same local network and leave the preview running. The preview uses HTTP port 80 and requires it to be free. Use the production preview for TV testing because it serves the compatibility bundle. The dev server is intended for editing on a modern browser and defaults to [http://mac-mini.local:5173](http://mac-mini.local:5173).

Select **Full screen** at the top right of the dashboard to hide the browser controls, and **Exit full screen** to bring them back. If the button is unavailable, check for a full-screen option in the TV browser. On the iPad, use Safari’s **Add to Home Screen** and **Open as Web App** when available. For a permanently hosted web app, serve the build over HTTPS.

## Set the location and calendar

Choose **Displays → Board layouts → Edit display** in Companion to set the weather city, clock time zone and format. A layout without its own settings uses the household defaults in `public/household.json`.

Choose **Add event** on Companion Home, enter its name and start time, select its audience, and save. Display-enabled events appear in the Family hub schedule. Members can keep an event private. Existing households manage events in Companion after their first import.

## Shared household planner

For everyday tasks and shopping, open `/prepare/` on the same host as your household display, or choose **Open Prepare** in Planner. Sign in with your member code to use your personal lists, or unlock with the household Planner code for shared items.

Prepare opens on **Tasks**. Choose a list, then **Add task**. Check off a task when it’s done, or open **Completed** to reopen it. In **Shopping**, use **Add item** for a purchase and **Mark bought** when you’ve picked it up. Use **More** for Calendar, Trips and other household tools.

To install Companion, open [Companion](https://home.ashiq.app/planner/) on your phone. Choose **Install Companion** on the sign-in screen or in **Household**. On iPhone, open the page in Safari and use **Share → Add to Home Screen**. Enable **Open as Web App** if Safari offers it, then tap **Add**. The Companion icon opens the phone app. Pairing and household changes require a connection.

To install Prepare on your phone, open `/prepare/` directly in Safari or Chrome over HTTPS and choose **Settings → Install Prepare**. On iPhone, follow **Share → Add to Home Screen** in Safari. The Prepare icon opens your items directly. You need a connection to view current household data and save changes.

Open **/planner** on your phone or iPad, using the same host address as your display. On the Mac running the preview, open `.home-display/planner-code.txt` or run `cat .home-display/planner-code.txt` from this folder. Enter that code once per editing browser. Use **Lock Planner** when handing an editing device to someone else.

Start in **Household → People**, add household members, then choose **Using Planner as** when recording completions. The planner supports:

- Calendar events with an owner, location, and a shared-screen toggle.
- Tasks with daily, weekday, weekly, or monthly recurrence and per-occurrence completion history.
- A shared shopping list with quantities, assignees, and purchase status.
- Trips with a dated itinerary, linked tasks, and linked purchases.
- Up to five shared photos for the Photo Frame.

### Personal and family task lists

On your phone, open **Companion → Content → New → Manage lists → New list** to create a family checklist. Existing tasks appear under **Family tasks** with their original dates, assignments and completion history.

For personal lists, first unlock Planner with the household code, choose your name under **Using Planner as**, then open **Content → Family tasks → Task identity → Member sign-in for personal lists → Create my member code**. Save the code in your password manager. Each family profile can enroll once. On another phone, use **Member sign-in for personal lists** on the lock screen and enter that code. Use **Lock Planner** before handing your phone to someone else.

When signed in as a member, new lists default to **Personal**. Choose **Family** when creating a list, or open a personal list and use **Share with family** later. Sharing includes completed items. Family members can check items off and reopen them under **Completed**. For a repeating task, reopen the latest completed occurrence to restore its due date.

## Pair a display

1. Open `/` on the TV or iPad and `/planner` on your phone using the same host. Unlock Companion with the household operator code.
2. Choose **Scan** on Home or Displays. Scan the QR or choose **Enter pairing code** and type the six characters shown on the display. Your phone camera can also open the QR link directly.
3. Enter the display name, choose or type a room, and tap **Continue · choose layout**. For a single board, choose a starting board and theme or reuse an existing layout. For a rotation, select **Choose layouts and fill boards**, choose one or more layouts in order, and fill the slots manually or with **Suggested fill**. Review the boards and theme, then select **Approve device**. Codes expire after ten minutes and each setup can be approved once.

To disconnect a TV, select it in **Displays**, open the gear and choose **Remove display**. When the TV next connects, it shows a fresh pairing code. Use that code in Companion to set it up again.

For iPad use over a local HTTP connection, enter the pairing code if the browser cannot open its camera. A production build served over HTTPS or localhost supports the offline kiosk shell.

## Use Companion

- **Home** shows your household summary and quick actions. **Add to list** and **Add event** open the corresponding editor. **Remote** opens the paired display or asks which one to control. Household members can use its board, fullscreen, night and brightness controls.
- **Displays** contains board layouts and devices. Choose **Board layouts → Edit display** to manage board rotation, widgets, brightness in sleep mode, touch input, city and time zone. A layout can be assigned to several devices. Open **Displays**, select a paired screen, and tap its board under **Boards**. On Family hub, tap a tile to edit it, drag to move it, or choose a position in settings. On a slot board, select a block to fill, replace or configure its widget. **Done** saves the assigned board and **Cancel** discards the draft. The gear opens brightness, rotation, theme, night mode and input settings specific to that device.
- **Content** contains the calendar, task lists, shopping, trips and photos. Private events and lists belong to the signed-in member. Share an event or task to make it eligible to appear on a board. **Prepare** provides the existing focused task and shopping workflow.
- **Household** contains people and account settings. Operators can open **Invite someone** to issue a member code for a household profile and share it privately. Members use their own codes for private content and can edit boards inside existing profiles.

From a paired display, open **Remote control** to switch boards, set brightness, start a scene, or send a note, timer or photo. For a one-time photo, choose a file from your phone, select its displays and duration, then send it without adding it to the household album. Device settings include schedule, health, settings copy and guest Wi-Fi. An operator can configure guest network details for a single paired display under **More controls**.

**Who’s home** in Household lets each member share Home or Away, pause for two hours, or stop sharing. A status expires after 12 hours. Network and near-home checks can update while Companion is open. The screen previews at `/screens/` cover the 47 handoff artboards using sample data.

**Family hub** shows a local clock, world clocks, weather and date above a two-day schedule and groceries. Select **Show on shared screens** when adding a shopping item in Companion. Portrait screens show a month calendar, an analog Tokyo clock, a grocery count and shared chores. Open [the sample household](https://home.ashiq.app/?demo=1) for a populated preview. Rotate your phone to switch layouts. The display can rotate through boards, or you can change boards with the arrow keys or a swipe. The iPad Full touch setting enables list checks with a five-second undo. View only allows navigation and expansion. Off ignores touch gestures. Scheduled night mode shows a dim clock. Keep screen awake requests browser wake lock where supported.

The hosted Worker sends change notifications over WebSocket. The local server uses server-sent events. The display fetches the latest authorized snapshot after a notification and also refreshes periodically. At startup, an online TV checks its assignment before showing a board. If the connection fails, a production kiosk can open its saved board for up to 72 hours after its last verification. Browser storage and device power settings affect offline availability.

## Local household storage

On upgrade the service deletes pre-Handoff 2 board definitions, including household-created boards. Surviving Handoff boards keep their rotation order. An empty rotation opens Family hub. Household records, display profiles and paired devices are preserved.

The server creates its operator code in `.home-display/planner-code.txt`. It imports an existing `.home-display/household-data.json` once into `.home-display/platform.sqlite`. Further edits go to SQLite. Member codes and existing provider credentials use their original local databases. Back up the entire `.home-display/` directory while the server is stopped. When using a trusted reverse proxy that terminates TLS, set `HOME_DISPLAY_ORIGIN` to the public HTTPS origin so sign-in and pairing validate that origin. Use `HOME_DISPLAY_DATA_DIR` to select a different folder for isolated testing.

## Appearance

Companion and each display have independent appearance settings. Choose among the twelve Handoff palettes, select Auto for day and night, or customize the accent and background. Retired light and dark selections migrate to Daylight and Midnight respectively. Operators can set household defaults and room presets in **Household → Household settings**. Device settings show where each value comes from and let you reset an override.

## Releases

Run `pnpm test` with Node.js 24 and Chrome to build the dashboard and Worker, then run the Worker and browser checks. Set `CHROME_BIN` if Chrome is installed in a different location.

GitHub Actions runs these checks on pull requests and pushes to `main`. With the repository variable `AUTO_DEPLOY` set to `true`, a passing push to `main` deploys the exact artifacts tested by that run to the existing Cloudflare Worker. Set `AUTO_DEPLOY` to `false` to pause automatic releases and keep the checks running. To deploy while automatic releases are paused, run **Test and deploy Home Display** manually from `main`.

The workflow reads `CLOUDFLARE_ACCOUNT_ID` from a GitHub Actions repository variable and `CLOUDFLARE_API_TOKEN` from the `production` environment secret. Use a Cloudflare API token with **Workers Editor** for the `home-display` Worker. For a direct deployment, provide those two values as environment variables locally and run `pnpm deploy`.

### Custom views and widgets

In **Companion → Displays → Board layouts**, edit a profile and select **Choose layouts**. Start with a named layout or choose **Build custom layout**. Select an empty block to choose a compatible widget, or use **Suggested fill**. **Household → Widget library** lets operators install individual widgets or select a collection and choose **Widgets only** or **Create board**. Members can request widgets. **Updates** lists available releases and prompts for any additional data access. **Preview draft** shows sample content at your chosen screen size and identifies the first widget that extends below it. Save the profile to update assigned displays. See the [widget platform guide](docs/widget-platform.md) for contribution and connection setup.

Connect Todoist accounts in **Companion → Household → Our home → Account**, then choose **Task account** independently on each to-do widget. See [Todoist setup and account selection](docs/widget-platform.md#connecting-todoist-to-a-to-do-widget) for the OAuth callback and required server secrets.
