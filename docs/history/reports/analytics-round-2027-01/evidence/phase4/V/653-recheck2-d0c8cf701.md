# PR 653: PASS at d0c8cf7011cffed2002702d110ac607c1a0a617a (replaces my FAIL of the same head)
Merged into main e78e42d6c. Merge #670 first. Logs in `653-d0c8cf701/`.

## Why the verdict changed
The remaining point C (the menu stays away after the shared file failed) is unchanged. I was asked to judge it as a known limit, and one thing I wrote was wrong: signing out is not out of reach, `/profile` has a "Sign out" button and that is where the press goes. It also needs a failure in the few seconds after the page loads, and a new tab (Firefox: a reload) repairs it. I call it acceptable, not fixed.
The PR text is wrong on one point: Firefox does not recover by itself when the shared file failed, only after a reload.

## Done this round, WebKit, Firefox and Chrome at 390 and 1440, 90 ms press
- Press while loading, then Escape, Tab, Back, page change or query change: no late menu when the file arrives. The same and a click elsewhere: no late redirect when the file really fails.
- Refused connection: one navigation, with redirect_url.
- Drag off the button: the lead's reading is right. Press, drag off, withdraw with Escape, then a click without a pointer press while the file is still loading: that one click is lost, the next one works. It needs a pointer drag and a screen-reader click within seconds, so it does not block. Without the Escape the menu opens when the file arrives, though the pointer was let go elsewhere.
- Signed-in member, unread badge, sign-out, icon sidebar: see `653-recheck-d0c8cf701.md`.

First-load JS 610,888 to 553,568 raw, 199,610 to 181,685 gzip, 168,442 to 153,480 Brotli.
Header ready, slow phone profile, median of 9, ms (main / PR): `/` 3265 / 3166, category 3271 / 3283, resource 2868 / 2809. LCP level (within 8 ms).

UNVERIFIED: real Safari, a touch device, a screen reader. Not repeated on this head: pixel comparison, drawer, admin menu (held at def598629).
