# Prepare

Work ID `prepare-pwa` · 5 December 2026

The existing Household Planner opens on Calendar. Eight equally prominent destinations, appearance controls, and a reload button compete with the everyday task of adding or checking off an item. The page advertises the Home Display manifest, so a home-screen launch leads to the display.

| ID | Priority | Acceptance |
| --- | --- | --- |
| R1 | Required | Discover Prepare from Planner and launch its dedicated standalone app into item management. Preserve the Home Display identity and existing Planner links, pairing and callbacks. |
| R2 | Required | Reach Tasks, Shopping and the contextual add action on a phone. Provide meaningful empty states, labeled controls and access to existing sections without horizontal overflow at 360px. |
| R3 | Required | Add, edit, complete and reopen tasks, mark shopping bought, cancel or confirm removal and see saved changes after refresh. Preserve member and list visibility rules. |
| R4 | Required | Show loading, sign-in, errors and recovery. Clearly communicate online requirements and keep private household responses out of offline storage. |

Prepare uses the household items and sessions already supported by Planner.

## Design review

Round 1. The designer recommended a dedicated Prepare entry, a Tasks and Shopping navigation bar, a More menu for other sections, and contextual item actions. The PM accepted R1–R4 with no changes requested. The phone layout should keep the active list and add action prominent, wrap long titles, provide visible keyboard focus and distinguish an empty list from a list with completed tasks.

## Decisions

- [TO-prepare-pwa-01](../decisions/TO-prepare-pwa-01.md) covers the install identity, shared editor and existing links.
- [TO-prepare-pwa-02](../decisions/TO-prepare-pwa-02.md) covers offline access and private household data.

## Implementation and verification plan

| Owner | Scope | Verification |
| --- | --- | --- |
| Interface developer | R2–R4 · Shared Planner, task lists and mobile styles | Phone navigation, list filtering, keyboard focus and persistence across edits |
| PWA developer | R1, R4 · HTML entry, Vite inputs, manifest, icons, install controls and scoped worker | Separate identity, direct launch and offline retry without household data |
| Test developer | R1–R4 · Browser journeys and production asset fixture | Exercise Prepare and legacy Planner against a disposable household |
| Coordinator | Integration, user guidance and decision records | Build, run the suite and resolve independent review findings |

Prepare uses the existing authenticated household API, revision checks and polling interval. Release through the existing static build and Worker deployment. No data migration is needed.

## Verified results

The production build and full `pnpm test` suite passed on the integrated working tree. The PM and QA exercised separate disposable households in Chrome and accepted R1–R4. The principal engineer and independent code reviewer approved the revised implementation.

- **R1.** Open Prepare in Planner launched the Tasks screen. Chrome reported zero installability errors. The manifest, icon assets and worker used the Prepare identity and scope. Existing TV pairing and Planner member sign-in passed.
- **R2.** All six secondary destinations opened from More. At 360 × 800, a 120-character shopping title wrapped within the viewport. Keyboard checks covered opening the editor and returning focus after saving or canceling. [Populated phone view](prepare-pwa/mobile-tasks.png)
- **R3.** Private task creation, editing, completion, reopening and purchase status survived the relevant save and refresh checks. Both cancellation and confirmation of removal worked.
- **R4.** Chrome showed the offline page on a dropped connection, then reopened Tasks on retry. Review found a delayed household reload could restore private content after locking. The fix invalidates outstanding reads on session changes. The regression test held an authenticated response through lock, released it and verified household-only access after unlock.

Physical iPhone and Android home-screen installation and launch remain unverified. This revision was tested locally.
