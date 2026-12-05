# Apple TV Clock proof

Pair the tvOS app with the web Companion on a phone. The Ambient board shows one fullscreen Clock. Standard custom boards place Clock widgets in their saved slots. Other widgets keep their positions and show their names with an availability message. Flexible grid and stack layouts require a different renderer.

Clock supports Digital, Analog, Word and Flip faces, 12/24-hour format, seconds, date, additional cities and burn-in shifting. Choose Daylight, Garden or Midnight for the board. In this build Auto follows the device appearance. The tvOS app displays the first assigned board. Rotation, remote commands and offline launch remain open.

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
| Assign a custom board with Clock and Calendar | Clock renders in its slot. Calendar keeps its assigned space and displays its availability. Reassign Ambient to return to fullscreen. |

Revocation takes effect on the next authorized sync. While already running and disconnected, the TV can continue ticking its last in-memory clock. Pending pairing survives app inactivity in memory until the code expires. If tvOS terminates the process before it receives its credential, reopen the app and scan the new code. Completed pairings survive relaunch in Keychain. Pairing and fresh launches require the service. Store timing observations without QR links, credentials or household content.

## Engineering checks

Run `bash native/AppleTV/check.sh` from the repo root on macOS. It type-checks the shared source with the macOS SDK and exercises challenge renewal, lost poll responses, revocation, credential scoping, clock preferences and revision jumps using scripted service responses. The CI job **Check Apple TV prototype** separately builds the tvOS simulator target. To repeat that build with Xcode installed:

```sh
xcodebuild -project native/AppleTV/HomeDisplayTV.xcodeproj \
  -scheme HomeDisplayTV -configuration Debug \
  -destination 'generic/platform=tvOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

The native client uses the existing pair-start, pair-poll and display-sync endpoints. It persists the display credential in the device Keychain scoped to the configured HTTPS origin. Each update notification triggers an authorized sync request. After the initial snapshot, the app accepts only changes that match its device baseline and next revision. A changed assignment, missing baseline or revision gap restores a full snapshot. A heartbeat covers dropped notifications. The app passes only clock inputs into its bundled JavaScriptCore renderer.

With dependencies installed and the web bundle built, run `bash native/AppleTV/simulator-journey.sh` on an Xcode-equipped Mac. It creates a temporary Apple TV Simulator and a loopback HTTPS household. XCUITest reads the six-character code from the app. A 390 px Chrome window enters that code in the real Companion, selects Ambient, then enables Show seconds and publishes the board. The test observes the ticking Clock on the simulator. Chrome uses a temporary profile that trusts the fixture certificate’s public key. Set CHROME_BIN to select a different Chrome executable. It then relaunches the app with its saved credential, removes the display and checks that pairing reappears. The script uses loopback port 18443, downloads a tvOS runtime if required and removes its temporary household, simulator and certificate authority when finished.


### Bundled Clock renderer

The app copies the Clock widget’s canonical manifest and its declared native entry, `src/widgets/clock/clock.js`, into its app bundle. The host reads the widget ID, host API compatibility, sizes, modes and capabilities before loading the renderer into JavaScriptCore. Clock declares zero capabilities. The host supplies only the instant, UTC offset, locale, zone and Clock formatting settings. SwiftUI draws the result. Each loaded package owns a JavaScript context and a bounded cache of date formatters. Package checks exercise the installed resources, separate contexts, rejected manifests, malformed entries and a 240-render timing sample against a 50 ms budget. The CI timings measure host-side render preparation. Device memory, GPU frame time and sustained foreground behavior require separate measurement.
