# App and TV startup

Work ID `startup-flash`. The app showed intermediate screens while code, session and display requests completed.

| ID | Acceptance |
| --- | --- |
| R1 | Companion and Prepare use a flat Daylight surface with one accessible loading status from the initial document through session resolution. Open the requested destination or actionable sign-in/error state directly. |
| R2 | A TV or preview uses the same surface through its first online assignment check. Open the assigned board, night display, pairing or recovery directly. An offline TV can show its eligible saved board. |
| R3 | Remove superseded startup markup, backgrounds and offline launch styling. Preserve explicitly configured views, pending edits, pairing and storage. |

In round 1 Design recommended the current Daylight canvas, centered system text and no controls during startup. Product accepted without changes. [TV startup cache decision](../decisions/TO-startup-flash-01.md)

## Implementation and verification

The three entry documents link render-blocking launch styles and include the same status markup used by React. The app waits for its initial session lookup before mounting account controls. TV startup holds its cached snapshot out of the rendered board and device actions during the first online assignment check.

The production build, Worker checks and full Chrome suite passed. Focused Chrome checks held scripts and session requests on all three entry points, held a returning TV's sync request, simulated a connection failure and confirmed that access denial clears the snapshot and opens pairing. The broader suite exercised installed Companion, Prepare offline launch, paired boards, night mode and removal. Product, QA and both engineering reviews accepted R1–R3. Physical phone and TV startup remain unverified.
