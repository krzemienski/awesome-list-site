---
name: Slow-connection and member sign-in checks
description: How to throttle the test browser without a script, and how to sign in as an ordinary member locally
---
**Slow connection:** `agent-browser inspect` prints a DevTools address. Open it in a second session, press Control+Shift+P, type "slow 3G" or "fast 3G", press Enter. The throttle applies to the first session while the second stays open.

**Member sign-in (development accounts only):** a `+clerk_test@example.com` account accepts the email code 424242. A first password sign-in in a fresh browser also asks for that code. Delete the local user row afterwards.

**Why:** short waits looked fine on a fast connection but failed on slow 3G, where the sign-in service took 15 to 20 seconds to load.

**How to apply:** use slow 3G for anything that waits for sign-in. To test an expired session, save the browser state, wait over a minute, then load it. Sign-up stops at a human check, so report it as unverified.

## Analytics together with a signed-in member
Build and run with `PUBLIC_SITE_URL=http://localhost:<port>` so localhost counts as the production host, and start the browser with `--host-resolver-rules=MAP *.com 127.0.0.1` (one rule only: agent-browser splits its args on commas).
**Why:** opening plain-http `awesome.video` mapped to the local server loses the Clerk session (secure cookies), and localhost is otherwise suppressed.
**How to apply:** override `navigator.webdriver`, accept analytics, read `window.dataLayer`. Rebuild normally afterwards.

## Blocking a request and signing in with agent-browser
- `network route '*/api/x' --abort` blocks; a `**/api/x*` pattern reports success but blocks nothing. Confirm with a fetch first.
- `tap` sends real touch events. A browser session does not survive between shell calls, so sign in and check in one call.
- On the sign-in form, focus the code button and press Enter; a click can land on nothing while the page scrolls.
**Why:** each of these looked like an app fault until the tool was checked.

## Several members, or one with an unconfirmed email
Create `+clerk_test` accounts on any domain through Clerk's development backend API and call our API with session tokens from it. Clerk refuses to leave an account with no confirmed address: add a second confirmed address, then unconfirm the primary, and sign in with the second.
**Why:** sign-up stops at a human check, and accounts made through the API start confirmed.
**How to apply:** delete the Clerk accounts and the local user rows afterwards. Local owner sign-in needs an `Origin` header.
