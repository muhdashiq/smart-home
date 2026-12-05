# Home Display platform redesign

Work ID `home-display-platform` · December 5, 2026

The household needs a readable, always-on board and a phone-sized Companion that controls what appears on it. The supplied Product & Engineering Spec defines the product direction. The 14 Screen Mocks artboards provide the visual reference. Their example household and data are illustrative.

| ID | Observable outcome |
| --- | --- |
| R1 | Open Companion Home, Displays, Content and Household on mobile and desktop. Add an event or list item and find it after reloading. Existing household and Prepare links remain usable. |
| R2 | The kiosk shows the assigned shared board, supports landscape and portrait, and has pairing, night and offline states. |
| R3 | A household operator can pair using a genuine QR or fallback code, then see and manage the display. |
| R4 | Create a board, choose a supported widget size and settings, preview and save. Clock, Calendar and List use display theme tokens. Existing boards still open. |
| R5 | The server enforces content visibility. The interface describes permissions that the service actually grants. |
| R6 | Phone actions are keyboard accessible and fit at 390px. Check landscape TV, portrait tablet, reduced motion and focus. |
| R7 | Distinguish verified browser behavior from native delivery, registry, external provider and service-level milestones. |

## Product inputs

The existing product is a React web kiosk and Companion PWA backed by a local household API or a deployed Worker. Implementation and acceptance use those entry points. Production performance and native platform rollout require their own validation.

## Design and engineering

Round 1 recommended the Home, Displays, Content and Household navigation, a white-card Family hub on a muted canvas, Sora headings and Inter body text. Portrait stacks the cards. Setup uses an actual QR and code. The PM accepted with no requested changes.

The Companion, kiosk and board editor have separate implementation owners. Integration covers the shared API, authentication, fonts, themes, pairing and browser suite. Saved layouts retain their existing identifiers and new settings have defaults. [TO-home-display-platform-01](../decisions/TO-home-display-platform-01.md) records the platform scope.

## Implementation and verification

The integrated working tree builds on `9276a9b`. One implementation owner handled each of the Companion, kiosk and board editor. The main session integrated the local and hosted service, authorization, themes and pairing. [TO-home-display-platform-02](../decisions/TO-home-display-platform-02.md) records the local data upgrade and recovery implications.

| Requirement | Evidence |
| --- | --- |
| R1 | Independent Chrome journeys exercised the four tabs at 390px, desktop navigation, quick event and list creation, saved edits after reload, and the existing Prepare workflows. |
| R2 | A production kiosk rendered the shared board at 1280×720 and 820×1180. QA disconnected it, cold-reloaded the saved board, checked a task offline and verified replay after reconnecting. Night/wake and touchscreen expand/close passed. A simulated 73-hour-old cache expired. |
| R3 | QA paired separate phone and display sessions using a six-character code, recovered from an invalid code, saw the phone-connected state, selected a room and Garden theme, previewed the device and revoked it. The service tested single-use approval and retry after a lost token response. |
| R4 | QA created a Blank board, placed an analog Clock M, month Calendar L and List M, previewed and saved the board, and confirmed placement in both orientations after reload. Package checks exercised templates, supported sizes and same-day calendar ordering. |
| R5 | Worker tests cover private-calendar and list isolation, preservation across another member's writes, operator-only actions, scoped task checks, repeat occurrences and undo. The local upgrade test imported a legacy JSON household into SQLite, preserved the original file and observed a realtime notification. |
| R6 | Browser checks covered representative viewports, keyboard editing, touch emulation and reduced motion settings. Chrome regression checks exercised legacy profile editing, Todoist bindings, fullscreen, revocation, offline Prepare and reconnect. Physical-device ergonomics, assistive technologies and full WCAG conformance need device testing. |
| R7 | Independent QA observed a shared item on the local display in about 55 ms in two runs. A percentile latency target, monthly availability, deployed WebSockets and sustained 72-hour operation have not been measured. |

The principal engineer and independent code reviewer rechecked corrections to session migration, pairing recovery, HTTPS origin handling, recurring checks and schedule ordering. The product manager accepted the browser redesign after exercising both the pairing and board-creation journeys.

## Remaining platform work

The implemented product is the responsive browser Companion and kiosk for one household, with operator and member access. The specification also describes native apps, household switching, separate admin and viewer roles, invites, external calendar accounts, signed third-party packages, an isolated developer runtime and SDK, per-field conflict resolution and scheduled board selection. Those are future platform work. Current boards rotate by interval with a separate night schedule, and versioned saves use the existing household revision.
