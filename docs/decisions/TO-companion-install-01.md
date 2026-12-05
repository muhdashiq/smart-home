# TO-companion-install-01 · Give Companion its own installed identity

Accepted by the product and engineering team on December 5, 2026 for P1–P5.

The root manifest opens the TV display. Changing its start URL would send existing display installations to Companion. A dedicated HTML entry and manifest at `/planner/` allow a phone to install Companion alongside the display and Prepare. Existing links to `/planner` must keep their pairing or scanner destination.

Companion needs a connection to access household data. Its service worker can show reconnect instructions without persisting household responses. Revisit this choice if offline household editing becomes a product requirement.
