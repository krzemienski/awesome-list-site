# The 52 "unclear" threads, settled (origin/main 30b7b9b3b)

Counts: still holds 9 (H31-H35) · fixed 2 · not a bug 25 · needs a running app 7 · dormant shared-limit 9.
Method: code reading; exporter rules also run directly (`node --import tsx`) and against the 4,267 public rows; live GETs of the taxonomy lists. No browser, build or server.

## Still holds (all low)
| H | Threads | What | Evidence | Owner |
|---|---|---|---|---|
| H31 | T87 T88 T89 T91 T92 | README export text edges: "Wait......" kept; a description repeating the title only after entity/bracket/comma cleanup is published ("Tom & Jerry - Tom & Jerry.", "Foo - Foo."); "ebook", "iphone", "mpv's" get capitalised | run on the real functions; 0 live rows repeat or have 4+ dots. Only live casing case seen: row 185689 "osx" becomes "Osx" | server/github/formatter.ts (D); server/validation/awesomeLint.ts (in no package) |
| H32 | T96 | Contents links for non-ASCII headings are wrong ("Vídeo" gives #vdeo; Cyrillic gives empty) | run; latent: no non-ASCII heading today | formatter.ts (D) |
| H33 | T74 | Narrow window with a mouse: drawer rows keep the oversized focus ring (rules scoped to .av-sidebar-shell; the drawer is a portal outside it) | read in code | client/src/styles/shell/sidebar-tree.css (B) |
| H34 | T85 | Link health says the unlisted gap was "removed or given a new address since the scan"; it also includes links already archived by remediation, which scans cover (linkHealthService.ts:259) and the list drops (:159) | read in code | LinkHealthDashboard.tsx (A) |
| H35 | T34 | Cancel landing between the final status read and the update: job stays "cancelled" but its last phase and log line say completed | read in code; millisecond window | server/ai/researchService.ts (C) |

## Fixed
T77, T80: LinkReportsPanel now uses handoffFocusOnUnmount, which holds the row element, waits until it leaves, and does not take focus from elsewhere.

## Needs a running app (shortest deciding experiment)
| Threads | Experiment | Holds if | Owner |
|---|---|---|---|
| T41 | Admin GET /api/github/sync-status and /sync-history on production; search the text for "params:" and "insert into" | either appears | export-link-health.ts (in no package) |
| T59 T60 | 320 px wide, pending resources with a related group: compare the table wrapper's scrollWidth with its width | wider (group label is nowrap). Buttons wrap by flex-wrap, so T59 probably fails | queues-review.css (A) |
| T63 | Edit dialog: pick a subcategory, delete it in another tab, Save; read document.activeElement | not the subcategory select | ResourceManager.tsx (A) |
| T102 | Revoke an API key by keyboard; read document.activeElement after the dialog closes | body | ApiKeysCard.tsx (in no package) |
| T147 | VoiceOver: open a research note offline, reconnect | "Loading research details" is not spoken | ResearchWorkspace.tsx (A) |
| T167 | 390x844, consent banner showing, long-title resource: elementFromPoint at the centre of top-next-collection, unscrolled | the banner is hit | ResourceTopNextSteps.tsx (in no package) |

## Dormant shared limit: T156 T157 T158 T161 T162 T163 T208 T209 T210
Confirmed: without ENRICHMENT_TOTAL_LIMIT_USD, limitSetting() is undefined, sharedLimit() returns null, assertWithinSharedLimit returns early and mayContinue returns true. .replit no longer sets it (#601). Caveats: the Replit secret value was not read (admin GET /api/enrichment/jobs returning sharedLimit null would prove it); deploy/cloudflare sets "0", ignored by owner rule.
totalEnrichmentSpend() does run without the setting (jobs list), so T159 is listed under not a bug instead.

## Not a bug
- T26: the lock holder only reads and inserts; a 2 s wait needs far more traffic than exists (an artificial holder would force it).
- T40, T43: admin-only text; the key detail shows catalog values. A failed run with an item error never stores an empty message.
- T44: the history details dialog lists errorMessages, and the job row carries the reason.
- T46: needs the shared client disabled between two adjacent calls; result is a "fill in manually" 422.
- T78: focus fallback when the person blurs during the request is the shared helper's designed behaviour.
- T90: capitalising is the rule unless the opening word is a known name.
- T95: the badge heading's real GitHub anchor keeps the trailing hyphen, which the code reserves.
- T101: needs a badly skewed clock and a failed refetch; the next load corrects it.
- T105, T106: fails only if the taxonomy read fails (database outage).
- T108: schema allows one child slug under two parents, but none exists (99 + 32 rows), and flat URLs cannot tell them apart anyway.
- T119: only by alternating browser Back and the page's Back; each does what it says.
- T135: the closing audit row records what was known at reclaim; the job row gets final usage.
- T149: the listing query is not seeded, so the page has mounted before it can settle; React renders before the delayed removal. Not run.
- T159: metadata is written only by the server, as numbers.
- T173: treated as loaded or not, a failed stylesheet leaves the page unstyled; the difference is the 3 s hold.
- T182: "Show all" expanding the page is what it says; the default list is short.
- T192: a database error in the optional lookup would fail the search anyway.
- T193, T194: only after zero strict results, and shown as a suggestion; a deliberate tradeoff.
- T200: oldest runs only.
- T207: the alert is assertive; content inserted with role=alert is announced.
- T242: export formatting was stable on all 4,267 descriptions.
- T243: only when the title changes too, so the row is being updated already.

## Totals for the whole set of 271
still holds 70 (H1-H35) · fixed 36 · not a bug 149 · needs a running app 7 · dormant 9.
