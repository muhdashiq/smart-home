# Companion installation

Users opening Companion on a phone received the TV install manifest. A home-screen launch must open the phone app even when the display and Prepare are independently installed on the same origin.

| ID | Acceptance |
| --- | --- |
| P1 | Companion serves its own name, icon, scope and start URL. Incoming pairing and scan links work. |
| P2 | Install Companion is reachable before sign-in and from Household. Supported browsers offer installation on tap. Others show manual instructions. Installed sessions hide the action. |
| P3 | A clean browser installs and launches the registered Companion in standalone mode at its own URL. |
| P4 | Display and Prepare retain their identities. Offline launch explains the connection requirement. Private API data stays out of caches. |
| P5 | Production serves the validated Companion, including both incoming URL forms and its launcher assets. |

In design round 1 the designer recommended a secondary install action on the sign-in screen and in Household. The PM accepted with no changes. The principal engineer split implementation across static routing and app identity, install interactions, and a Chromium installation regression check. The main session owns integration, documentation and release verification.

[Companion app identity decision](../decisions/TO-companion-install-01.md)

## Verification

The build, Worker and browser suites passed. Independent checks installed TV and Companion alongside each other, launched each by its saved identity, exercised signed-out and Household install controls, and confirmed offline recovery without household API cache entries. Pairing and scan links retained their destination.

Cloudflare Worker version 13 serves this release. A fresh Chrome profile installed from the public HTTPS site and opened a standalone Companion window at `https://home.ashiq.app/planner/`. Production also passed icon, manifest, service worker and legacy URL checks. iPhone and Android guidance was exercised under emulation. Physical phone installation was unavailable.
