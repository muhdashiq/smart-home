# A widget library and view editor for Home Display

**Implemented and browser-verified · 5 December 2026 · widget-composition**

Give household editors a way to answer three questions before saving a display profile. Which widget shows the information I want? Which instance am I changing? Will the result fit on the screen? Give maintainers one registration step that makes a reviewed widget available throughout that journey.

## Baseline screen review

I exercised the local production build in Chrome with a synthetic household. I created a profile, opened a grid view, added the four other catalog types to its starting clock, saved, assigned it to a device, and inspected playback. The connected-account consent step used the repository’s test fixture. Measurements describe this scenario.

| Screen | Observation | Product consequence |
| --- | --- | --- |
| [Desktop Planner, 1280 × 800](widget-composition/planner-desktop.png) | Views and Today widgets sit side by side above Custom views. The custom view has its own layout controls. The catalog sits below the last instance and offers widget names in a select. | To add another widget, the editor passes settings for widgets already placed. The screen gives little help choosing between Current weather and Upcoming weather. |
| [Phone Planner, 390 × 844](widget-composition/planner-phone.png) | Clock settings and the start of Current weather filled the captured viewport. The five-widget profile editor contained 84 form controls. The whole Planner page measured 5,027 CSS pixels high. | Adding a second task widget or finding its account involves scanning repeated controls. The cost increases with each instance. |
| [Display, 1920 × 1080](widget-composition/display-1080p.png) | The clock and temperature were prominent. With the five default widget sizes, the photo tile ended at y = 1,290. Only its top was visible at the bottom of the captured viewport. | A valid arrangement can put content out of sight on an unattended TV. A preview needs to use the target viewport and the draft layout. |

Keep the display’s large clock and weather numerals, theme support, stable instance identities and per-tile retry. The developer preview already renders synthetic data in each published size. The new editor can reuse that approach for choosing widgets. [Existing platform and contribution flow](../widget-platform.md)

## Release criteria

| ID | Priority | Observable acceptance |
| --- | --- | --- |
| R1 · Discover | First release | In a test library of 30 entries, find forecast by purpose, inspect an example, source and supported sizes, recover from an empty search and add two instances to the intended view. |
| R2 · Compose and preview | First release | Edit one of two task widgets with different accounts, move it using a keyboard and preview the unsaved layout. Returning retains the draft. Cancel preserves the saved display. Save and reload preserve order and both account selections. At 12 widgets the editor explains the limit and lets the user edit or remove one. |
| R3 · Preserve playback | First release | Open a legacy profile, cancel an edit and compare its saved layout and paired playback. Save a deliberate change and verify paired playback updates. An unavailable account and a failed tile each have a local status while siblings continue. Private connected tasks stay out of offline snapshots. |
| R4 · Extend the library | First release | A contributor following the guide adds a sixth trusted widget using existing capabilities and one package registration. It appears in search, configuration, synthetic preview and playback without edits to those screens. Catalog validation rejects duplicate identities, incompatible APIs and missing renderers before release. |
| R5 · Share weather refreshes | Follow-up | Two visible weather widgets requesting the same eligible location and dataset share one upstream fetch per due window. A different location receives its own data. Verify request counts and freshness with a controlled clock and network fixture. |

## Screen design

**Displays → Edit profile.** Start with the list of views in playback order. Show each view’s enabled state alongside its name. Selecting Today opens its existing choices. Selecting a custom view opens its composition. Keep time zone, appearance, location and sleep schedule under profile settings. Keep device assignment in Account.

**View editor.** On desktop, keep the view list beside the active view. Put **Add widget** beside the view title. Give each instance a compact row showing its position, type, source and size. Expand one row to change its settings, move it earlier or later, or remove it. Two otherwise identical clocks remain distinguishable by position. Explain why the final widget cannot be removed and when a view or profile reaches its limit.

```text
Kitchen display                              Preview draft    Save display
Views in rotation          Morning                             Add widget
  Today          On        Layout   Grid
  Morning        On        1  Clock       Compact
  Evening        Off       2  To-do       Household tasks    Wide
                           3  To-do       Work               Wide    Edit
  Profile settings
```

**Add widget.** Search by name or purpose. Each result shows what it displays, where the data comes from and the sizes it supports. Selecting a result shows a synthetic example. **Add to Morning** inserts an instance and returns focus to its row. Empty results offer **Clear search**.

**Preview draft.** Render the active view at a selected target viewport using the same grid, typography, theme and tile components as playback. Label the data as a sample. Mark the first tile that crosses the viewport edge and name it in text, for example, “Photos extends below this screen.” Link back to that tile to change its size or move it into another view. An editor can still save a deliberately scrolling layout. Returning from preview preserves edits. A failed save keeps the draft open with the error.

**Phone and keyboard.** At 700 CSS pixels and below, show the view list and active editor as successive screens. Back restores the previous selection. Keep Preview draft and Save display reachable. Use the existing theme colors and system type, 16 px body text, 19 px subsection headings and 44 px touch buttons. Expose expanded state, provide visible focus, and announce additions and moves. Test both a light and a dark theme and reduced motion.

## Release sequence and decision

1. Build a prototype with the five real types and a 30-entry synthetic catalog. Have a household editor build Morning with two task sources, identify the off-screen tile and correct it. Record completion, wrong-instance edits and requests for help.
2. Prove the contributor path with a sixth widget. Keep stable type and instance IDs. Generate the catalog and renderer lookup from one declaration, with a metadata-only projection for server validation. Verify the existing local and Worker save paths.
3. Pilot one paired display after the release criteria pass. Check long titles, photos and viewing-distance readability on a physical iPad and Samsung TV. These checks and the household usability session are pending. The paired Chrome scenario establishes the baseline only.

The first release covers reviewed widgets bundled with Home Display. Public publishing adds publisher identity, isolation, upgrades and withdrawal. Revisit those obligations when a publisher and catalog operator are identified. [Scope and playback decision](../decisions/TO-widget-composition-01.md)

**Design review, round 1.** The senior product designer recommended the focused editor and target-size draft preview. The product manager accepted R1–R4 for the proposal and R5 as a separate follow-up. No design revisions requested. Verify saved account selections and paired playback separately from the synthetic preview.

## Implementation and verification

The implementation covers R1–R4. The editor owns the unsaved profile and selected view, and playback keeps its existing persisted profile format. The preview renders synthetic content inside a target-sized viewport. The registration contract keeps server-side validation independent of React. Existing deployment and rollback procedures apply because the work introduces no stored-data migration. R5 remains a separate release.

### Results

| Requirement | Evidence from the integrated build |
| --- | --- |
| R1 | A temporary 30-entry catalog exercised discovery and purpose search. Chrome exercised empty-result recovery, keyboard focus after clearing search, samples and repeated additions. |
| R2 | Chrome exercised one expanded instance, keyboard reordering, cross-view transfer, the 12-widget limit, a failed save followed by retry, and Cancel after preview. At 390 × 844 the five-widget Planner page measured 2,272 CSS pixels, down from 5,027 in the baseline. The 1920 × 1080 draft identified Photos and opened its settings. |
| R3 | A paired display picked up saved changes and legacy Today playback passed. Disconnecting one task account changed its tile to an unavailable status while the other kept rendering. Private task titles stayed out of local storage. Draft previews used the two selected account names and synthetic task content without contacting the private feed. |
| R4 | One temporary package registration supplied a sixth widget to the library, sample, developer preview, profile validator and playback. The package test verified configuration defaults and saved settings, and rejected a missing renderer, duplicate package identity and incompatible host API. |

The full production build, Worker and Chrome suite passed with `pnpm test`. A separate local Vite server exercised profile save and display readback. The principal engineer, code reviewer, user QA and product manager reviewed the integrated release. Review corrections covered keyboard focus after clearing search, connected-account sample fidelity and overflow order on rearranged Today cards. The household walkthrough and physical hardware checks remain pilot gates.

[Desktop editor](widget-composition/composition-desktop.png) · [Phone editor](widget-composition/composition-phone.png) · [TV draft preview](widget-composition/draft-tv.png)
