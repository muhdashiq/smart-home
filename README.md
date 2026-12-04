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

Open **/planner** on your phone or iPad, using the same host address as your display. On the Mac running the preview, open `.home-display/planner-code.txt` or run `cat .home-display/planner-code.txt` from this folder. Enter that code once per editing browser. Use **Lock Planner** when handing an editing device to someone else.

Start in **Family**, add household members, then choose **Using Planner as** when recording completions. The planner supports:

- Calendar events with an owner, location, and a shared-screen toggle.
- Tasks with daily, weekday, weekly, or monthly recurrence and per-occurrence completion history.
- A shared shopping list with quantities, assignees, and purchase status.
- Trips with a dated itinerary, linked tasks, and linked purchases.
- Up to five shared photos for the Photo Frame.

## Manage the TVs and iPad from Planner

Unlock [Planner](https://home.ashiq.app/planner) and open **Account → Display devices** to manage access for TVs and iPads. Open [Home Display](https://home.ashiq.app) on the device to show its QR code. On your phone, tap **Add device**, scan the code, match the device ID, name it, and tap **Approve device**. You can also scan the QR code with your phone’s Camera app to open the approval screen. The device opens the dashboard automatically once approved.

Use **Remove** next to a device to revoke its paired access. On its next sync, the display returns to the pairing screen. Devices paired before this feature need to pair again once to appear in the account list.

Open **Planner → Displays**. **Default display** controls every screen still using the original dashboard URL. To configure screens independently, add a named display such as **Kitchen TV**, **Dining TV**, or **Common iPad**, then bookmark its link once on the matching device. Renaming a display keeps its link.

In each display’s settings, choose and order its views and widgets, set the rotation interval, enable larger text, or choose a weather city and clock time zone. Open displays pick up edits within about eight seconds. A screen keeps its last synced dashboard data when the connection drops and refreshes automatically when it returns. Cached photos depend on browser storage capacity. Open every device on the same server URL to share the same household data.

Open dashboards check for a new production build every minute and when they reconnect or regain focus. A new build reloads the current display link automatically. Refresh each dashboard once when first installing a build with this feature. Planner tabs stay open for editing.

The first launch imports events from `public/household.json`. After that, edit the shared calendar in Planner. Default weather location and time zone still come from that configuration file.

Planner data persists in `.home-display/household-data.json` on the Mac. Keep the preview private to your trusted home network. Anyone who can reach its address can see items shared to the display, and the planner code controls editing. This prototype uses the running Mac for sync.

## Releases

Run `pnpm test` with Node.js 24 and Chrome to build the dashboard and Worker, then run the Worker and browser checks. Set `CHROME_BIN` if Chrome is installed in a different location.

GitHub Actions runs these checks on pull requests and pushes to `main`. With the repository variable `AUTO_DEPLOY` set to `true`, a passing push to `main` deploys the exact artifacts tested by that run to the existing Cloudflare Worker. Set `AUTO_DEPLOY` to `false` to pause automatic releases and keep the checks running. To deploy while automatic releases are paused, run **Test and deploy Home Display** manually from `main`.

The workflow reads `CLOUDFLARE_ACCOUNT_ID` from a GitHub Actions repository variable and `CLOUDFLARE_API_TOKEN` from the `production` environment secret. Use a Cloudflare API token with **Workers Editor** for the `home-display` Worker. For a direct deployment, provide those two values as environment variables locally and run `pnpm deploy`.
