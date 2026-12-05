# Apple TV Clock proof

This tvOS app pairs with the existing phone Companion and renders one fullscreen digital Clock from the assigned Ambient clock board. Its clock reads the board’s 12/24-hour, seconds, date, time zone and burn-in settings. This proof uses white text on black. Other layouts, clock faces, theme styling, board rotation, remote commands, native phone apps and offline launch are later work.

## Build and pair

1. On a Mac with full Xcode and its tvOS platform installed, open `HomeDisplayTV.xcodeproj`. Select the **HomeDisplayTV** target. In **Build Settings**, search for **HOME_DISPLAY_ORIGIN** and enter the HTTPS origin of the test household, for example `https://display.example.org`. Both devices must reach that origin and trust its certificate. For a local service behind a TLS proxy, set the server's `HOME_DISPLAY_ORIGIN` to that same public origin. The target ships with an empty origin so the tester chooses the household explicitly.
2. For a physical device, enable development on the Apple TV, pair it in Xcode’s **Devices and Simulators**, select your signing team and use a bundle identifier your team controls. Select the Apple TV as the run destination. A tvOS 16 or newer simulator can exercise the UI before hardware testing.
3. Run the app. On your phone, unlock the same household’s Companion with the operator code. Scan the QR with the phone camera or use **Scan → Enter pairing code** in Companion and enter the six characters shown on the TV. Name the display, select a room, choose **Ambient clock** as its layout and approve the device.
4. On the phone, open **Displays**, choose the paired Apple TV and open **Ambient** under **Boards**. Tap the fullscreen Clock tile, then **Widget settings**. Toggle **Show seconds**, tap **Save**, then **Done** to publish the board. Seconds should now tick on the Apple TV. Repeat with **24-hour time** and record the result.

## Gate 1 device checks

| Action | Evidence to record |
| --- | --- |
| Pair via QR and repeat with manual entry | Device, OS, app revision, elapsed scan-to-first-clock time, and whether the phone-connected state appeared |
| Change seconds and time format | Time from tapping Done to the Apple TV changing while its app remains open |
| Briefly leave the TV app while the phone is setting it up, then reopen it | The same unexpired code can still finish setup. |
| Let an unused code expire | Fresh code appears automatically and the old one can no longer claim the TV |
| Disconnect the TV, save two clock changes, reconnect | Latest clock appears without re-pairing or relaunching |
| Relaunch and then remove the online display from Companion | Relaunch restores the paired clock. Removal clears the clock and starts fresh pairing. |
| Assign a board without a fullscreen digital Clock | TV asks for an Ambient clock layout. Reassigning a supported board restores the clock. |

Revocation takes effect on the next authorized sync. While already running and disconnected, the TV can continue ticking its last in-memory clock. Pending pairing survives app inactivity in memory until the code expires. If tvOS terminates the process before it receives its credential, reopen the app and scan the new code. Completed pairings survive relaunch in Keychain. Pairing and fresh launches require the service. Store timing observations without QR links, credentials or household content.

## Engineering checks

Run `bash native/AppleTV/check.sh` from the repo root on macOS. It type-checks the shared source with the macOS SDK and exercises challenge renewal, lost poll responses, revocation, credential scoping, clock preferences and revision jumps using scripted service responses. The CI job **Check Apple TV prototype** separately builds the tvOS simulator target. To repeat that build with Xcode installed:

```sh
xcodebuild -project native/AppleTV/HomeDisplayTV.xcodeproj \
  -scheme HomeDisplayTV -configuration Debug \
  -destination 'generic/platform=tvOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

The native client uses the existing pair-start, pair-poll and display-sync endpoints. It persists the display credential in the device Keychain scoped to the configured HTTPS origin. Each update notification triggers an authorized snapshot request. A heartbeat and full snapshot after reconnection cover dropped notifications. The app passes only clock inputs into its bundled JavaScriptCore renderer.
