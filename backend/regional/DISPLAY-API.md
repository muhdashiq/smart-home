# Regional display pairing pilot

Apply the numbered migrations in order to a disposable pilot project. The existing web and native display clients continue to use their deployed household service. This pilot exercises the regional database and PostgREST contracts directly.

## Pair a screen

1. Before starting a request, the display generates a UUID request ID and two independent 32-byte random values, encoded as lowercase hex. Keep the proof and device token in protected device storage. Keep these values out of the QR and logs. Retrying a lost response uses the same three inputs.
2. A trusted regional edge forwards `start_display_pairing(request_id, proof, device_token)` using its service credential. Return only the resulting `id`, `shortCode` and `expiresAt` to the device. Encode the UUID in the phone claim link. Pairing lasts ten minutes. The database stores SHA-256 verifiers for the device secrets.
3. An owner or admin signs into the Companion. For manual input, call `resolve_display_code(target_household, pair_code)` with that member’s JWT. Each user gets up to 20 manual lookups per ten-minute window across their households. A null result means the lookup was unavailable. A QR supplies the challenge ID directly.
4. Call `claim_display(target_household, challenge_id, target_board, display_name)` using the approver’s JWT. The chosen board must belong to that household. An identical retry by the same approver recovers the original device ID during the challenge lifetime. The first successful claim consumes the code.
5. The trusted edge forwards the display’s `poll_display_pairing(challenge_id, proof)`. The waiting response is `{"paired":false}`. Approval returns `paired` and `deviceId`; the display already holds its long-lived token, so an interrupted poll can be repeated. Clear the proof after successful pairing.
6. Call `display_board_snapshot(device_id, device_token)` via the same edge. Each read rechecks the assigned device, credential, expiry and board. The response includes device name, effective theme/source, settings revision, board revision, template slots and the board's projected Clock widgets. The M1 projection accepts defined sizes, face modes, time formats and a boolean seconds setting. Each projected Clock carries its original slot ID. Built-in templates use catalog slots matched by explicit ID or original fill position and declared size. Freeform layouts use the original widget index. Saving through `save_board` changes the next snapshot.
7. An owner or admin calls `revoke_display(target_household, device_id)` with their JWT. Repeating removal succeeds. Subsequent device reads and poll retries fail. Device tokens expire one year after approval.

Service-role credentials belong only on the regional gateway or disposable CI host. Before exposing a device gateway, configure HTTPS, per-client request limits and redacted request logging there. The browser and TV must never obtain the service key. Provider provisioning, production routing and delivering this regional endpoint through native clients are separate rollout work.

## Tests

`tests/display-pairing.sql` runs after `tests/access.sql` on the isolated EU and US database fixtures. It exercises concurrent-safe claim semantics, roles, foreign households, expiry, retries, privacy, manual-code throttling and revocation. `tests/display-api.mjs` uses disposable Supabase Auth and PostgREST at loopback, signs in a synthetic owner, pairs a display, edits its Clock and verifies revocation through HTTP.

## Regional management updates

Migration 005 uses a private Supabase Broadcast channel per household. Signed-in owners and admins can receive monotonically increasing invalidation revisions. A display change, board edit, membership change or household theme change signals the channel. The phone re-reads its current role and display settings after subscribing, reconnecting or receiving an event. It discards superseded reads. An in-progress rename retains its original settings revision, so a second operator’s edit can produce a conflict.

The database sends the revision. Realtime adds its generated message UUID to the delivered payload. Realtime caches join permissions until a new token or subscription. A removed operator can consequently receive revision signals during that window, while fresh settings reads enforce the current membership. Each physical display still uses its own device-authorized read path. [Supabase Realtime authorization](https://supabase.com/docs/guides/realtime/authorization) · [Database Broadcast](https://supabase.com/docs/guides/realtime/broadcast)

The disposable Supabase CI probe uses actual email/password sessions, private subscriptions, database changes and authorized reads to exercise ownership, foreign-household denial, content-free delivery and reconnect catch-up. Monthly availability, sustained household load and physical mobile networking remain separate release measurements.
