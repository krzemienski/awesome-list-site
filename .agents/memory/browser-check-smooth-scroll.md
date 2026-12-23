---
name: Browser checks and smooth scrolling
description: Why clicks on below-fold controls silently do nothing during browser checks
---
Scroll a below-fold control into view, wait about a second, then click. Keep the whole browser session in one shell call.

**Why:** the site scrolls smoothly, so a click sent straight away lands where the control used to be and still reports success. This looks like a broken button. The browser also closes between shell calls.

**How to apply:** if a click "succeeds" but nothing changes, repeat it after the wait before calling it a bug. A full-page capture also briefly changes the layout, so it can show scroll hints that real visitors do not see.

**Blocked hosts change the layout:** blocking outside hosts (used for analytics checks) makes every card preview image fail, and the cards get shorter. Judge layout and scroll position with normal network access and analytics declined.

**Phone-speed timing:** starting a performance trace or taking a screenshot makes the next key or tap look about 500 ms slow. Do one throwaway key press first, then measure. Open each control several times: the search window was fast on its first open and over the limit on later ones.
