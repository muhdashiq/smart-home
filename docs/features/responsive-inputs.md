# Responsive input screens

Users reported screens breaking while entering values. The existing artboards remain the visual reference.

| ID | Acceptance |
| --- | --- |
| R1 | Exercise sign-in, pairing, quick actions, content, household, display settings, board tools and shared Prepare inputs with focus and actual values. |
| R2 | Controls, labels, errors and actions fit at 320 CSS px through desktop, including transitions between mobile and desktop layouts. |
| R3 | At short viewport heights and in landscape, fields and actions remain reachable by vertical scrolling. Resizing preserves drafts. |
| R4 | Save, cancel and validation work. Preserve zoom, focus visibility and the board proportions. |
| R5 | Verify the deployed assets and a public input flow. |

Testing uses disposable households. Short viewport tests simulate the visible area available above a keyboard.

The designer recommended fluid rows and scrollable editor panels in round 1. Product accepted without changes. Engineering assigned the shared household forms and the display and widget tools to separate developers, with independent regression tests and production verification. [Decision TO-responsive-inputs-01](../decisions/TO-responsive-inputs-01.md)

## Results

A 100-character list name made the 320px task editor 1,415px wide. Long saved member, room and board names also expanded Account, display details and widget selection. The revised controls fit their containers and long values wrap. The widget action grows vertically when its destination board name spans several lines.

The full test suite passed. Permanent Chrome tests enter a long list and task name, resize a focused form at 15 viewport sizes, check individual controls for clipping or obstruction, recover from a validation error, save a task, cancel an edit and reopen the saved data. They also pair a display, save a long room name and use a long board name in the widget picker. Separate checks covered trips, itinerary times, shopping, photo upload and captions, Prepare forms, board editing and the picker at 320×250.

Product, QA, engineering and independent code review accepted the revised release. Cloudflare version 14 serves build `e76281e4-d7c4-4530-a835-0a9be1749f82`. Production sign-in checks in both apps retained focus and input across 20 widths from 320px through 1440px and at 200% pinch zoom. The public Companion also installed and reopened standalone. Keyboard-constrained heights were simulated in Chrome. Physical iOS and Android keyboards were unavailable.
