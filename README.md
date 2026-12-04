# Home Display

A React and Vite prototype for a shared iPad and Samsung TV browser. It shows the household clock, current weather, the next four forecast hours, a three-day outlook, and the next configured family event.

## Try it on the TVs and iPad

Use Node.js 22.12+ and pnpm.

```sh
pnpm install
pnpm build
pnpm preview
```

Open [http://mac-mini.local:4173](http://mac-mini.local:4173) in the Samsung Internet app on each TV and in Safari on the iPad. If a device cannot resolve `mac-mini.local`, use the **Network** URL Vite prints. Keep the Mac and test devices on the same local network and leave the preview running. Use the production preview for TV testing because it serves the compatibility bundle. The dev server is intended for editing on a modern browser and defaults to [http://mac-mini.local:5173](http://mac-mini.local:5173).

Use **Full screen** where the browser offers it. On the iPad, use Safari’s **Add to Home Screen** and **Open as Web App** when available. For a permanently hosted web app, serve the build over HTTPS.

## Set the location and event

- **Weather:** Bengaluru is the initial preview location. Use the city button to select a different location on that screen. To change the default on all screens, edit `location` in [public/household.json](public/household.json). The display retrieves current conditions and forecasts from Open-Meteo, keeps the last successful forecast on that device, and labels sample weather if it cannot fetch real data.
- **Clock:** Set the household’s IANA time zone in `timeZone`. The initial setting is Asia/Kolkata. Weather forecast hours follow the selected city’s time zone.
- **Next event:** Add future events to `events` in [public/household.json](public/household.json), using an ISO date and time with its UTC offset. The display chooses the earliest upcoming event. Set `showSampleEvent` to `false` for an empty state after the last event passes.

```json
{
  "title": "School pickup",
  "startAt": "2027-01-15T16:30:00+05:30",
  "person": "Parent",
  "location": "School gate"
}
```

Rebuild and refresh the screens after editing the shared configuration. To see the forecast layout without an internet connection, open the URL with `?demo=1` for labeled sample weather.
