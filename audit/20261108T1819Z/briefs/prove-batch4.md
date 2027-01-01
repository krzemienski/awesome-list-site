# Prove deploy batch 4 on production (#341 / #337 duplicate redirect, #340 consent opt-out)
Goal (owner brief): zero known production defects. A fix counts as done only once it is proven against the live production SHA in a real browser and with real requests.
Precondition: `curl -s https://awesome.video/api/version` returns revision 396abf2c… (or later). Record it at the start and again at the end. If it is still 5c0d66af, stop and report.
Rules:
- Never read .env.
- Never sign in or out, and never click any Sign in, Sign up or Sign out control.
- Write no scripts or scratch files in /tmp.
- Evidence goes under /Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/batch4/.
- Append one row per check to /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/matrix-fixes.tsv. Columns: id, check, width, sha, PASS|FAIL, evidence path, note.
- Use the chrome-devtools MCP (new_page, resize_page, navigate_page, list_network_requests, evaluate_script, take_screenshot), plus single curl reads.

## A. #337 redirect. Curl steps 1-5 and 7 are ALREADY PASSED by the lead (matrix-fixes.tsv P337-01..06). Do step 6 (browser) only.
The 27 pairs are in migrations/0061_resource_duplicate_of.sql at origin/main. Extract them from the VALUES list.
1. For every pair, run `curl -s -o /dev/null -w '%{http_code} %{redirect_url}' https://awesome.video/resource/<archived>`. Expect `301 …/resource/<kept>`.
2. For every pair, run the same against `/api/resources/<archived>`. Expect `301 …/api/resources/<kept>`.
3. Check that the query string survives: `/resource/<first archived>?utm_source=x` must 301 to `/resource/<kept>?utm_source=x`.
4. An archived id with no pointer still answers 410 on /resource and 404 on /api. Find one by fetching an archived id that is not in the 27 pairs. If you can't identify one, record UNVERIFIED with the reason. Don't guess.
5. A random non-existent id (999999999) still answers 404.
6. Browser at 1280, 768 and 390: open /resource/<one archived id>. The URL must end on /resource/<kept>, the kept resource must render, and the console must show no errors. Signed out only.
7. /sitemap.xml contains none of the 27 archived ids.

## B. #340 consent opt-out (fresh isolated page per case; check i.replit.com/api/send in the network list)
1. Fresh context: load /. Before any choice, /api/send beacons > 0. This is by design; record the count.
2. Click Decline on the banner, then reload / and open /categories. Expect 0 POST to i.replit.com/api/send after the reload. localStorage umami.disabled is '1' and analytics-umami-disabled-by-app is '1'.
3. In the same context, open Cookie settings, choose Allow and save, then reload. Expect /api/send > 0 again and umami.disabled removed.
4. Previously declined visitor: fresh context, set localStorage analytics-consent='denied' with no umami keys (evaluate_script, then reload). Expect 0 /api/send and the flag set by the boot script.
5. Cookie-only decline: fresh context, set document.cookie 'analytics-consent=denied; Path=/' with empty localStorage, then reload. Expect 0 /api/send.
6. Hand-set flag: fresh context, set umami.disabled='1' with no marker, click Allow, then reload. Expect the flag still '1' and 0 /api/send.
7. The banner text and Cookie settings text read "Unless you decline, our host Replit counts page views without cookies; Decline stops that on this browser." /privacy (or wherever the policy lives) says "Unless you decline, the platform counts page visits without cookies."
Run B1–B2 at 390 and 1280. The rest only at 1280.

Report PASS/FAIL per row with evidence paths, the SHA at start and end, and anything UNVERIFIED with the reason.

## B8. Analytics after Decline (S1 H-07/H-08/H-10, fresh capture on this SHA)
In the declined context from B2, navigate home → a category → a resource → back, waiting 6 s after each step. List all requests to google-analytics.com, analytics.google.com, googletagmanager.com, mixpanel.com, posthog.com, amplitude.com and i.replit.com/api/send. Expect 0 for every vendor after the decline. In an allowed context (B3), count GA4 `collect` requests with `en=page_view` per SPA navigation. Expect 1 per navigation, and report any second hit carrying `ae=a`. On a 404 URL (/resource/999999999, in a fresh signed-out context), count POSTs to the dead-link telemetry endpoint. Expect 1.

## C. #344 sign-in card centring (signed out; never click Sign in, Sign up or Sign out)
Use emulate for 390x844 mobile, and resize_page for 768x1024 and 1280x900. On /sign-in and /sign-up, read the rects of .page-content-wrap (computed padding-inline-start/end), cl-rootBox and cl-card. Expect equal left and right gutters within 1 px (390: card about 20..370; 768: about 181..581; 1280: about 437..837). Before, at 5c0d66af, the gutters were 20/60, 171/191 and 427/447. Also check that home at 390 still pads 20/60 (unchanged). Take a screenshot of each.
