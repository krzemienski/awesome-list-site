# PR 653: FAIL at d0c8cf7011cffed2002702d110ac607c1a0a617a (one point left)
Merged into main 558505a2c, which is the base. Production builds; Chrome (system), Playwright WebKit 2336 and Firefox 1538. Logs and probe in `653-d0c8cf701/`. Earlier report: `653.md`.

| Finding at def598629 | Now |
|---|---|
| A. WebKit: a waiting press was not withdrawn | Fixed. Escape, Tab, Back and page change withdraw it in all three browsers |
| B. One click ran the fallback twice and lost the return address | Fixed. One navigation, `/sign-in?redirect_url=%2Fabout`, with 0, 90 and 200 ms presses in all three |
| C. No recovery after a failed load | Half fixed, see below |

## Must fix: C, WebKit and Firefox
When the connection drops, `AccountMenu-*.js` and the file it imports, `dropdown-menu-*.js`, both fail. The retry (`client/src/lib/lazy-optional.tsx`, `retryingImport`) gives a new address only to AccountMenu. It is fetched, but its own import of `dropdown-menu-*.js` keeps the old address, which these browsers hold as failed, so the import rejects with no request for that file.

| Connection returns, then a press on /about | Chrome | WebKit | Firefox |
|---|---|---|---|
| Both files dropped, nobody had pressed | opens | goes to sign-in, every time | goes to sign-in, every time |
| Only the shared file dropped | opens | goes to sign-in | goes to sign-in |
| Only AccountMenu dropped | opens | opens | opens |
| Browser's own offline mode while loading | opens | goes to sign-in | opened (one run) |

Requests after the return: WebKit and Firefox `AccountMenu?retry=1`, `?retry=2`, never `dropdown-menu`; Chrome also asks for `dropdown-menu`. A new page load repairs Firefox; in this WebKit build it did not. On main the menu is in the first file, so this cannot happen there. Signed in, each press goes to /profile, so "Sign out" in the menu is out of reach until a reload.
Repro: `node rec.mjs webkit` (or firefox) with the proxy from `653/`.
Ways out: build the menu and its Radix code as one file, or give the shared file a new address as well.

## The open items from last time
- Signed-in member, 1440 and 390: same items, name and unread badge (3) as main; Notifications opens. File missing: goes to /profile.
- Sign out from the menu on localhost: signed out, back to /, visitor menu afterwards, as main.
- Collapsed icon sidebar: cannot occur. AppSidebar uses `collapsible="none"` and nothing passes `tooltip`, so nothing is lost.

## Holds
First-load JS raw 610,888 to 553,568, gzip 199,608 to 181,657, brotli 168,345 to 153,589; no menu, popper or tooltip code left. eslint equal (sidebar.tsx 2, rest 0). Merges cleanly. Click, tap, Enter, Space and Arrow Down at 390, before and after loading, in Chrome and WebKit; Escape returns focus. File arriving while the button is held down works in all three.

## UNVERIFIED
Real Safari, a screen reader. The contact files that also use lazyOptional are not in this build. Not repeated on this head: load times, pixel comparison, drawer and admin menu (all held at def598629).

Cleanup: development members deleted, 0 left.
