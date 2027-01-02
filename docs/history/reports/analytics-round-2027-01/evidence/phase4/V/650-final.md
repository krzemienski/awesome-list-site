# PR #650: PASS at e5d00a3cd4bac391781ebc65a6d384d3186e8735
Verdict by the lead, from Lane A's runs (650-r2-main-2, -main-3, -pr, -pr-3; the author is Lane F) and the diff. It replaces the FAIL at db81cb28e in 650.md.
An event recorded before Decline is never sent after a new Allow (main sends it): offline, 503, mixed queue, two tabs, reload. Allowed all along: every event accepted once, also after a retry and after offline; the count field never leaves the browser. Storage blocked: nothing is sent, as on main.
Known, not blocking: if the first upload after reconnecting answers 503, the SDK drops its offline queue (main does the same, no Decline needed).
UNVERIFIED: Firefox, Safari, session replay switched on. The transport hook is not a documented API of Amplitude; the code says to check it at every upgrade.
