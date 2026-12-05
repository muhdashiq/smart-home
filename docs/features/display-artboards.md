# Display artboards

The supplied Home Display screen mocks are the visual acceptance reference. Round 1 on 5 December 2026 was recommended by Design and accepted by Product without changes.

| ID | Observable outcome |
| --- | --- |
| D1 | A 1280 × 720 TV shows the artboard 1 Daylight layout. Four clock, world, weather and date tiles sit above the schedule and groceries. |
| D2 | An 820 × 1180 portrait screen shows artboard 4. A month calendar, upcoming event, analog world clock, grocery count and shared chores occupy their own regions. |
| D3 | Pairing uses the split dark layout of artboard 2, with a working QR, fallback code and expiry. Night mode uses the time, date and secondary details of artboard 3. |
| D4 | Opening an already paired TV or saved profile link uses the redesigned board. Companion Displays opens a device list, then the device preview and controls shown in artboard 8. |
| D5 | Exercise pairing, normal and legacy profiles, saved edits and preview. Compare populated reference-size renders, including night and pairing. |

The implementation splits board rendering, pairing/night and Companion navigation into separate work items. Integration owns display profile normalization, shared shopping projection, synthetic previews, verification and release. See [layout upgrade decision](../decisions/TO-display-artboards-01.md).

## Verification and release

Engineering, Product, QA and independent code review accepted the revised implementation. The full production build, Worker integration suite and Chrome suite passed. Separate browser sessions exercised phone pairing, code recovery, saved board selection, remote preview, night and wake, revocation, and the conversion of an offline kiosk snapshot. Checks with older purchased groceries and completed chores confirmed that open items remain visible. A public sample loaded without household API calls. At the two reference viewport sizes the six primary card bounds matched the authored grids.

Cloudflare Worker version 11 was deployed to home.ashiq.app. Production Chrome verified the build ID, issued QR and fallback code, phone sign-in route, and both sample layouts. Physical TV and iPad panels were unavailable. End-to-end phone approval used an isolated test household.
