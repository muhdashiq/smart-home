# Home Display

A React and Vite prototype for a shared iPad and Samsung TV browser. It shows the household clock, current weather, the next four forecast hours, a three-day outlook, and the next configured family event.

## Try it on the TVs and iPad

Use Node.js 22.12+ and pnpm.

```sh
pnpm install
pnpm build
pnpm preview
```

Open [http://mac-mini.local](http://mac-mini.local) in the Samsung Internet app on each TV and in Safari on the iPad. If a device cannot resolve `mac-mini.local`, use the Mac’s local network IP address shown by Vite. Keep the Mac and test devices on the same local network and leave the preview running. The preview uses HTTP port 80 and requires it to be free. Use the production preview for TV testing because it serves the compatibility bundle. The dev server is intended for editing on a modern browser and defaults to [http://mac-mini.local:5173](http://mac-mini.local:5173).

Select **Full screen** at the top right of the dashboard to hide the browser controls, and **Exit full screen** to bring them back. If the button is unavailable, check for a full-screen option in the TV browser. On the iPad, use Safari’s **Add to Home Screen** and **Open as Web App** when available. For a permanently hosted web app, serve the build over HTTPS.

## Set the location and event

- **Weather:** Set a weather city for a screen from **Planner → Displays**. The household fallback is Bengaluru, configured in [public/household.json](public/household.json). Each screen caches its most recent Open-Meteo forecast.
- **Clock:** Set a screen’s IANA time zone in **Planner → Displays** or leave it blank to use the household time zone. The initial household setting is Asia/Kolkata.
- **Next event:** Add future events to `events` in [public/household.json](public/household.json), using an ISO date and time with its UTC offset. The display chooses the earliest upcoming event. Set `showSampleEvent` to `false` for an empty state after the last event passes.

```json
{
  "title": "School pickup",
  "startAt": "2027-01-15T16:30:00+05:30",
  "person": "Parent",
  "location": "School gate"
}
```

Rebuild after editing the shared configuration. To see the forecast layout without an internet connection, open the URL with `?demo=1` for labeled sample weather.

## Shared household planner

For everyday tasks and shopping, open `/prepare/` on the same host as your household display, or choose **Open Prepare** in Planner. Sign in with your member code to use your personal lists, or unlock with the household Planner code for shared items.

Prepare opens on **Tasks**. Choose a list, then **Add task**. Check off a task when it’s done, or open **Completed** to reopen it. In **Shopping**, use **Add item** for a purchase and **Mark bought** when you’ve picked it up. Use **More** for Calendar, Trips and other household tools.

To install Prepare on your phone, open `/prepare/` directly in Safari or Chrome over HTTPS and choose **Settings → Install Prepare**. On iPhone, follow **Share → Add to Home Screen** in Safari. The Prepare icon opens your items directly. You need a connection to view current household data and save changes.

Open **/planner** on your phone or iPad, using the same host address as your display. On the Mac running the preview, open `.home-display/planner-code.txt` or run `cat .home-display/planner-code.txt` from this folder. Enter that code once per editing browser. Use **Lock Planner** when handing an editing device to someone else.

Start in **Family**, add household members, then choose **Using Planner as** when recording completions. The planner supports:

- Calendar events with an owner, location, and a shared-screen toggle.
- Tasks with daily, weekday, weekly, or monthly recurrence and per-occurrence completion history.
- A shared shopping list with quantities, assignees, and purchase status.
- Trips with a dated itinerary, linked tasks, and linked purchases.
- Up to five shared photos for the Photo Frame.

### Personal and family task lists

On your phone, open **Planner → Tasks → New list** to create a family checklist. Existing tasks appear under **Family tasks** with their original dates, assignments and completion history.

For personal lists, first unlock Planner with the household code, choose your name under **Using Planner as**, then open **Tasks → Member sign-in for personal lists → Create my member code**. Save the code in your password manager. Each family profile can enroll once. On another phone, use **Member sign-in for personal lists** on the lock screen and enter that code. Use **Lock Planner** before handing your phone to someone else.

When signed in as a member, new lists default to **Personal**. Choose **Family** when creating a list, or open a personal list and use **Share with family** later. Sharing includes completed items. Family members can check items off and reopen them under **Completed**. For a repeating task, reopen the latest completed occurrence to restore its due date.

## Manage the TVs and iPad from Planner

Unlock [Planner](https://home.ashiq.app/planner) and open **Account → Display devices** to manage access for TVs and iPads. Open [Home Display](https://home.ashiq.app) on the device to show its QR code. On your phone, tap **Add device**, scan the code, match the device ID, name it, and tap **Approve device**. You can also scan the QR code with your phone’s Camera app to open the approval screen. The device opens the dashboard automatically once approved.

Use **Remove** next to a device to revoke its paired access. On its next sync, the display returns to the pairing screen. Devices paired before this feature need to pair again once to appear in the account list.

Open **Planner → Displays** to create display profiles such as **Kitchen TV**, **Dining TV**, or **Common iPad**. In **Account → Display devices**, select one or more devices and choose **Assign profile**. Paired devices adopt their bookmarked profile on their first sync and keep the same link when you reassign them from Planner. Reassign a device before deleting its current profile.

In each display’s settings, choose and order its views and widgets, set the rotation interval, enable larger text, or choose a weather city and clock time zone. Open displays pick up edits within about eight seconds. A screen keeps its last synced dashboard data when the connection drops and refreshes automatically when it returns. Cached photos depend on browser storage capacity. Open every device on the same server URL to share the same household data.

Each profile can run **Sleep mode** daily using its clock time zone. Set a sleep time, wake time, clock color, and dimness. During the scheduled hours, the display shows a clock on black and pauses rotation. Use **Keep screen awake when supported** to request a wake lock while the dashboard is visible. Sleep mode dims the dashboard itself. The device still controls its physical backlight and power.

In **Account**, check each device’s connection, current profile, last reported view, and build. Set a room to filter devices, then select any visible devices to send a temporary sleep or wake override, pin a view, send a message, or reload the dashboard. Each selected device reports its own action status. A disconnected device receives a pending action only if it reconnects before the action expires.

Open dashboards check for a new production build every minute and when they reconnect or regain focus. A new build reloads the current display link automatically. Refresh each dashboard once when first installing a build with this feature. Planner tabs stay open for editing.

The first launch imports events from `public/household.json`. After that, edit the shared calendar in Planner. Default weather location and time zone still come from that configuration file.

Planner data persists in `.home-display/household-data.json` on the Mac. Keep the preview private to your trusted home network. Anyone who can reach its address can see items shared to the display, and the planner code controls editing. This prototype uses the running Mac for sync.

## Appearance

Open **Planner appearance** to choose a palette for this browser. Under **Displays**, edit a profile, open **Display appearance**, pick a swatch, and choose **Save display** to apply it to devices using that profile.

The picker includes eight dark and eight light palettes. Each assigns colors to the page background, cards, raised surfaces, primary and secondary text, borders, and accents. The palette tests check text and accent colors against all three surfaces at a minimum contrast of 4.5:1. The design follows [IBM Carbon’s role-based color guidance](https://www.carbondesignsystem.com/building-blocks/foundations/color/overview) and [WCAG text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

## Releases

Run `pnpm test` with Node.js 24 and Chrome to build the dashboard and Worker, then run the Worker and browser checks. Set `CHROME_BIN` if Chrome is installed in a different location.

GitHub Actions runs these checks on pull requests and pushes to `main`. With the repository variable `AUTO_DEPLOY` set to `true`, a passing push to `main` deploys the exact artifacts tested by that run to the existing Cloudflare Worker. Set `AUTO_DEPLOY` to `false` to pause automatic releases and keep the checks running. To deploy while automatic releases are paused, run **Test and deploy Home Display** manually from `main`.

The workflow reads `CLOUDFLARE_ACCOUNT_ID` from a GitHub Actions repository variable and `CLOUDFLARE_API_TOKEN` from the `production` environment secret. Use a Cloudflare API token with **Workers Editor** for the `home-display` Worker. For a direct deployment, provide those two values as environment variables locally and run `pnpm deploy`.

### Custom views and widgets

In **Planner → Displays**, edit a profile and select **Add view**. Open **Add widget**, search by name or purpose, inspect the sample and add it to your view. Expand a widget row to change its size, source or timing. **Preview draft** shows sample content at your chosen screen size and identifies the first widget that extends below it. Save the profile to update assigned displays. See the [widget platform guide](docs/widget-platform.md) for contribution and connection setup.

Connect Todoist accounts in **Planner → Account**, then choose **Task account** independently on each to-do widget. See [Todoist setup and account selection](docs/widget-platform.md#connecting-todoist-to-a-to-do-widget) for the OAuth callback and required server secrets.
