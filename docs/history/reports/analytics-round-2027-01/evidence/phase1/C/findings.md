# Lane C: public pages, signed out, https://awesome.video

Production /api/version 68bf81287a9a27ba80a8058642c2092ff92778ad (#618). agent-browser 0.27.0, session r27-C, 390x844 and 1440x900, navigator.webdriver=true (app analytics suppressed by design).

## Result
No suspected bug survived checking. 0 reproduced, 0 code-only.

## Live (observed on production)
- #520 home "Largest topics" links: present (home-1440.png). The brief says "later retired"; not retired on production (client/src/components/home/HomeTopTopics.tsx:28). Under ?kind= the nav is labelled "Largest matching topics" and links keep the kind.
- #521 related order: server HTML and hydrated page agree on 192131, 192086, 190696 (resource-parity.txt).
- #522 matching category links above search results (m_search_q_hls.png).
- #618 version: /api/version.
- Not exercised: #526 tag suggestions and #537 410 pages (need a missing page in a browser).

## Checks that passed
- Title, description, canonical, listed ids: server HTML = hydrated on 14 listing/static routes incl. ?page=2, ?page=999, ?sortBy=name-desc (ssr.json, hyd.tsv), and on 3 resources.
- Counts: kind tiles and categories each sum to 4,267; Players & Clients subcategories sum to 493; 21 search facet values for q=hls match the filtered totals (facet-counts.txt; API only).
- Pagers: ?page=999/abc/0 clamp with a notice; jump box invalid/high values; Back/Forward on category, tag and search pagers.
- Filters: category subcategory + kind selects, reload, Back, Forward; deep links with tags+sort+view, bad subcategory/provider/sort/format, clear messages.
- Search dialog: empty, 1 char, & % + " / #, c++, c#, accented, full-width, no result, 600 chars, arrows, Enter, Escape with focus return, Close.
- Search page: same inputs, 700 chars, filter sheet at 390, sort + reload, typed query + Back.
- Aborted API: search, category listing, categories nav, tag, journeys each show an error; search, listing, tag, journeys and nav recover with Retry. Resource page still renders with its API aborted.
- Keyboard: skip link, visible outline on first 8 tab stops, dialog focus return.
- Consent: decline persists over reload, footer Cookie settings dialog opens, focus returns (keyboard), Allow and Decline save.
- Theme: system, accent and font apply and persist.
- 19 routes at 390: no horizontal overflow, no broken images (sheet0-3.png). Resource pages at both widths likewise.
- Gated routes signed out redirect to /sign-in with redirect_url; /submit, /continue-learning, /settings show signed-out states.
- Missing pages by curl: 404 for category, subcategory, sub-subcategory, tag, resource, /nope, /journey/1, extra path segments.
- agent-browser `errors` output was empty wherever run.

## Looked like bugs, ruled out
- Focus lands on a Favorite button after Forward: deliberate (client/src/lib/route-focus.ts, firstControlOnScreen).
- Categories Retry "dead": my click hit the hidden sidebar Retry.
- Escape left the tab hidden (drawer, share): headless artifact.
- ?view=compact appears on other listings: saved view preference.
- Punctuation-only in-category search lists everything: by design (shared/searchNormalize.ts header).

## Disclosure
I opened /journey/1 in the browser (a guessed id that does not exist). The brief warns the browser 404 page POSTs telemetry, so one dead-link telemetry POST probably reached production. Not verified on the network.

## Not checked
Signed-in states; /collection/:shareId (no share id); export downloads; AI recommendation generation; Suggest edit / Report broken link (not clicked); clipboard copy (headless Chrome uses the native share sheet); offline banner and slow (delayed, not aborted) API; analytics network behaviour on Allow; touch emulation, real devices, Safari/Firefox; UI clicks on search provider/format/skill/tag facets; full Tab order beyond the header.

Sandbox: agent-browser needs ~/.agent-browser, so browser and network commands ran with the sandbox disabled (documented retry).
