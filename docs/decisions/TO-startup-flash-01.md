# TO-startup-flash-01 · Verify the TV assignment before showing a saved board

Accepted by Product and Engineering, 5 December 2026. Applies to R2.

Painting a saved board immediately minimizes latency but can show an outdated layout or another assignment before synchronization. An online launch waits for the first sync. An offline launch or failed connection uses the existing eligible snapshot. Preview isolation, authorization and cache expiry still apply.

The trade-off is a loading status for up to the network timeout on a slow connection. Revisit if measured launch times justify a faster authoritative assignment check.
