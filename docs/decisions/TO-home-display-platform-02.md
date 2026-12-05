# TO-home-display-platform-02 · Use the same pairing and privacy service locally

Accepted · Main session · December 5, 2026

R3 and R5 require pairing and privacy controls to behave consistently on a home server and the hosted deployment. Previously the local server allowed anonymous display reads and implemented only part of the production API.

Keeping separate handlers would duplicate device enrollment, visibility, and authentication rules. Both servers now use one handler with SQLite storage. On first local launch the server imports the existing household JSON into platform.sqlite in a transaction. The original file stays available as a pre-upgrade snapshot. The local server continues to use its existing member database, provider credentials and operator code. Existing local editing browsers sign in again and local kiosks pair once.

Back up the data directory before a rollout. Restoring the old local version after new writes requires exporting the latest household row to JSON first. Revisit the adapter if local household size outgrows a single SQLite process.
