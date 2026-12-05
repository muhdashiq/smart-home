# Companion artboards

The phone Companion should follow the supplied artboards 6–14 at 390 × 844. Design recommended the reference compositions in round 1 and Product accepted them without changes.

| ID | Acceptance |
| --- | --- |
| C1 | Home shows the household and date, greeting, scan, real paired screens, quick actions, agenda and grocery count. |
| C2 | A device board opens a spatial editor. Select, move, change, add and remove supported widgets. Done updates the board and Cancel discards edits. |
| C3 | The picker and widget settings use the artboard sheets and show the sizes and rendering settings that the selected widget supports. |
| C4 | Scanning and manual pairing, recognized-device setup, display detail and grouped device settings follow artboards 7, 8 and 12. |
| C5 | Content and Household use grouped list, calendar, people and widget cards with real audiences and actions. |
| C6 | Check populated phone captures, keyboard alternatives, navigation, safe areas and desktop compatibility. |
| C7 | Deploy the tested release and verify the public phone entry point. |

The plan divides the Home and household navigation, spatial board editing, widget picker/settings, and pairing/device settings flows into separate ownership areas. [Native Family hub editing decision](../decisions/TO-companion-artboards-01.md)

Device appearance uses persisted overrides for each paired screen. [Device settings decision](../decisions/TO-companion-artboards-02.md)

## Acceptance and release

Product accepted the populated phone captures for artboards 6–14. QA exercised manual pairing, Home, Content, Household, device settings, the active Family hub editor, saving a style and world-clock cities to a paired kiosk, and discarding an edit. Desktop keyboard navigation and dialog focus also passed. The clock editor prevents resizing below the configured city count. Device appearance tests covered two devices sharing one profile, the dashboard and preview, and a schedule save following a night-mode toggle.

The complete package, production build, Worker and Chrome suite passed. An isolated workerd instance exercised SQLite pairing and device-specific settings. Cloudflare Worker version 12 serves the release at home.ashiq.app. Chrome verified the production phone shell and Companion bundle against build 02196853-a091-498b-aca5-ed457e1d8696, a live TV QR and fallback code, the phone sign-in link and both display preview orientations. Signed-in changes were tested on disposable households. Physical phone and TV hardware were unavailable.
