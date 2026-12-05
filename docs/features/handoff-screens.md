# Handoff 2 screens

Work ID `handoff-screens`. The December 5 Handoff 2 canvas contains 47 TV, iPad, Companion and reference artboards. Acceptance uses the existing web display and Companion, with a separate household session to observe edits.

| ID | Observable outcome |
| --- | --- |
| R1 | Landscape and portrait layouts render saved boards with authorized household data. |
| R2 | QR and code pairing, expiry, revocation and night mode work on display. |
| R3 | Companion Home, Display, Content and Household navigate to real records and respect visibility. |
| R4 | Select layouts, fill compatible slots, customize a draft, preview and publish. |
| R5 | Discover, search, browse collections, inspect and manage installed widgets. |
| R6 | Choose themes, inspect inheritance, reset settings and copy to selected displays. |
| R7 | Remotely control screens, run scenes and schedules and show timed moments. |
| R8 | Presence is voluntary, expires and can be paused or revoked. Health uses actual device reports. |
| R9 | All reference boards are inspectable at their authored sizes. |
| R10 | Normal entry points, back navigation and keyboard/touch work across the live journeys. |

Design round 1 recommended the existing application own household actions and a separate sample gallery preserve the reference screens. Product accepted without changes. See [TO-handoff-screens-01](../decisions/TO-handoff-screens-01.md).

R6 amendment removes the pre-handoff palette everywhere. Design and Product accepted round 1. Retired dark selections migrate to Midnight and retired light selections migrate to Daylight, preserving unrelated data and custom styling. The handoff's six dark and six light presets are current. [Theme migration decision](../decisions/TO-handoff-screens-02.md)

**R11.** The owner authorized deleting all pre-Handoff 2 boards, including household-created boards. Remove old board definitions and selectors, clean references and retain pairing and shared source content. The first remaining board in rotation is the fallback, or Family hub when the rotation is empty. The local store had one default profile rotating Today and no device assignments before cleanup.

## Verification and rollout

The board cleanup ran on the local SQLite database and its archived JSON import. The default profile now rotates Family hub. Shared household records and device identities were checked before and after the migration. [Board migration decision](../decisions/TO-handoff-screens-03.md)

Chrome loaded all 47 artboards and checked their links and dimensions. Separate live journeys exercised pairing, board publication and rotation, mobile sharing, remote controls and tablet routines. SQLite and Worker checks covered persistence, access control and device behavior. Product, Engineering, Code Review and User QA accepted the integrated changes. Physical TV and iPad testing and production deployment remain unverified.

**R12.** Remove the weather provider credit from the kiosk, draft preview and weather tile, including the Family hub gallery example. Product accepted the first design round. The gallery importer preserves the edit on regeneration. The production build passed and Chrome rendered all 47 artboards.
