# TO-tv-pairing-recovery-01 · Honor the TV's pairing during kiosk sync

Accepted · Home Display team · December 5, 2026

R1 requires removal to take effect when the open kiosk next reaches the service. A browser can hold both a TV credential and a Companion login. Falling back to the Companion login after a recognized TV loses its pairing would allow that kiosk to continue showing household data. Requiring device credentials for every request would also affect existing planner-only access.

Kiosk sync will honor the recognized TV credential and return an authorization failure when that device is revoked. The phone's authenticated preview still uses its existing read route. This choice works with existing cookies and stored devices and requires no migration. Revisit if the kiosk and Companion move to completely separate authentication contexts.
