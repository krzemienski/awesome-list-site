---
name: Slow-connection and member sign-in checks
description: How to throttle the test browser without a script, and how to sign in as an ordinary member locally
---
**Slow connection:** `agent-browser inspect` prints a DevTools address. Open it in a second session, press Control+Shift+P, type "slow 3G" or "fast 3G", press Enter. The throttle applies to the first session while the second stays open.

**Member sign-in (development accounts only):** a `+clerk_test@example.com` account accepts the email code 424242. A first password sign-in in a fresh browser also asks for that code. Delete the local user row afterwards.

**Why:** short waits looked fine on a fast connection but failed on slow 3G, where the sign-in service took 15 to 20 seconds to load.

**How to apply:** use slow 3G for anything that waits for sign-in. To test an expired session, save the browser state, wait over a minute, then load it. Sign-up stops at a human check, so report it as unverified.
