# TV pairing recovery

Work ID `tv-pairing-recovery`. A TV removed from Companion should explain what happened and let a household member pair it again using their phone.

| Requirement | Acceptance |
| --- | --- |
| R1 | Once the open TV learns that its pairing has ended, it clears the household board and shows a recovery heading automatically, including during in-app sleep. |
| R2 | The TV offers a fresh QR code and manual code. Approval on the phone opens the newly assigned board in the same TV tab. A new TV retains its first-time welcome. |
| R3 | A failed connection alone preserves existing offline display behavior. After confirmed access loss, code preparation, errors and expiry keep a visible setup screen, with automatic recovery and a manual retry. |
| R4 | Companion identifies the selected TV and explains that it returns to setup when online. |

## Design review

In round 1 the designer recommended the existing pairing screen with a persistent recovery heading and both pairing methods. The product manager accepted R1–R4 and requested no changes. The browser regression must exercise removal and re-pairing without a tester refreshing the TV.

## Implementation and verification plan

The display client owns R1–R3 and the Companion confirmation owns R4. Keep the pairing instructions available in the kiosk shell and use existing sync notifications and polling to learn about removal. The server must honor removal even when the kiosk browser also holds a Companion login. [TO-tv-pairing-recovery-01](../decisions/TO-tv-pairing-recovery-01.md) records the credential decision.

Exercise the production browser build with separate TV and phone sessions. Remove the paired device in Companion, read the new code on the original TV and approve its new assignment. Check the server's mixed-cookie case and run the repository test suite.

## Review and results

Engineering and code review identified a clock-skew issue in R2–R3. The server now returns the code's remaining lifetime, and the TV measures elapsed time using its monotonic clock. The client also supports the original ten-minute challenges from an older server. Both reviewers accepted the correction.

QA and Product each exercised the production build in isolated Chrome sessions. The same TV showed its initial board, entered Night mode, cleared its cached board on removal, displayed the recovery heading while pairing was unavailable, and retried automatically. With the TV clock ten minutes fast, the phone used the displayed code to assign a Focus board, which opened on that TV. The removal dialog and README matched the flow. The worker test verified revocation with both TV and Companion cookies and continued access to an authorized preview.

Run the focused regression with `node test/browser.mjs --tv-pairing-recovery` after building the display and Worker. Physical TV hardware and phone-camera scanning were outside the browser verification.

The full `pnpm test` suite passed, including the open-TV regression.
