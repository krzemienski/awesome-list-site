# Initial JS growth since 2026-12-04 (diagnosis only)

Method: local clones under $TMPDIR/r27-b (main checkout untouched), `vite build` with the public `VITE_*` values from `.replit`, closure = manifest entry plus static `imports`, gzip -9, brotli q11. Per-module bytes = minified bytes attributed through a `--sourcemap` build. Lockfiles differ only by server-side `jose`, so one install served all commits. Node 26.

## 1. Local build matches live
| | raw | gzip | brotli |
|---|---|---|---|
| dd773ed6 local | 593,240 | 193,927 | 163,471 |
| dd773ed6 as reported from production, Dec 4 | 594,323 | 194,282 | 163,721 |
| 68bf81287 local | 619,428 | 202,830 | 171,078 |
| 68bf81287 live | 620,549 | 203,177 | 171,276 |
| growth (local) | +26,188 | +8,903 | +7,607 |

Both differ from live by about +1.1 KB raw / +350 gzip / +200 brotli (Replit secrets: Clerk key, GA id).

## 2. Module changes (minified bytes)
Added: `lib/route-focus.ts` 7,511; `shared/tagNames.ts` 5,716; `lib/scroll-restoration.ts` 1,940; `shared/resourceKinds-core.ts` 1,575; `shared/seo-head.ts` 1,326; `shared/resourceFacets-core.ts` 1,180; `lib/nav-state.ts` 1,175; six smaller (180 to 627).
Removed: `shared/seo-templates.ts` 8,037; `lib/not-found-suggestion.ts` 1,967.
Grown: `shared/tagNormalize.ts` +3,512; `ui/toaster.tsx` +3,307; `App.tsx` +2,199; `main.tsx` +941; `hooks/focus-handoff.ts` +921; `ui/dialog.tsx` +695; `SEOHead.tsx` +593. Shrunk: `lib/nav-history.ts` -3,065.
Raw data: `bundle-modules-dd773ed6-vs-68bf81287.json`.

## 3. Which merges added most
All 78 first-parent commits touching client/shared/vite were built, then the 37 inside wave2 (`bundle-bisect-*.txt`).

Largest first-parent step: **f15390024 "Merge wave2" (2026-12-23): +14,898 raw / +5,979 gzip / +4,500 br. It is also where gzip and brotli first crossed the ceilings** (608,951 / 200,195 / 168,392 local, before the live offset; previous 594,053 / 194,216 / 163,892).

Top five units (wave2 broken into its commits):
| # | commit | raw | gzip | br |
|---|---|---|---|---|
| 1 | 58961195d #614 ship-20 | +6,785 | +2,295 | +1,703 |
| 2 | 638048467 one name, page and count per tag (wave2) | +5,836 | +2,245 | +1,955 |
| 3 | a82b132ae one tag rule (wave2) | +2,305 | +1,224 | +941 |
| 4 | ccd37f9be #577 | +3,273 | +1,019 | +672 |
| 5 | d81b79e67 #586 | +2,306 | +791 | +695 |

No single merge explains it; the rest is many small accessibility and navigation fixes. Two merges reduced it: #580 (-7,356 raw / -3,093 gzip) and #583 (-2,030 / -793).

## 4. What could leave the closure
Savings measured by rebuilding 68bf81287 with the module stubbed or lazily imported. Stubs estimate what a lazy split removes; they are not fixes, and the lazy versions were not built into working UI or driven. Needed: 3,177 gzip / 3,276 br (live).

| rank | change | where | raw / gzip / br saved | risk |
|---|---|---|---|---|
| 1 | Remove the unused tooltip (no caller passes `SidebarMenuButton`'s `tooltip`; `TooltipProvider` then has no consumer) | `app-providers.tsx:11,37`; `ui/sidebar.tsx:16-22,278,~896` | 8,293 / 2,643 / 1,861 | Lowest: dead at runtime (rg `tooltip=` finds only the recharts one in admin) |
| 2 | Import `web-vitals` dynamically | `hooks/use-analytics.tsx:3,126-130` | 8,768 / 3,044 / 2,566 | Touches measurement: a page hidden before the chunk arrives loses its samples |
| 3 | Lazy account menu and breadcrumb dropdown | `AppHeader.tsx:16,121`; `ResourceBreadcrumbAncestorDisclosure.tsx:17` | 20,999 / 5,198 / 4,096 alone | Medium: first open by click or keyboard, focus return |
| 4 | Lazy cookie-settings dialog (RadioGroup) | `consent-banner.tsx:7,319-374` | 5,992 / 1,955 / 1,339 | Low to medium: first open waits for a chunk; focus |
| 5 | Lazy Toaster | `app-providers.tsx:12,38` | 3,473 / 1,055 / 882 | Medium: live region must exist before the first message; `ResourceDetail.tsx:595-598` relies on toast timing |
| - | Move tag casing tables out | `shared/tagNames.ts` | 5,688 / 2,759 / 2,402 | Not recommended: breadcrumbs show these names |

Measured combinations (savings are not additive):
| set | gzip / br saved | live estimate gzip / br | meets ceilings |
|---|---|---|---|
| **1 + 3** | **18,041 / 14,760** | **185,136 / 156,516** | yes, ~15 KB / ~11 KB spare (shared popper/floating-ui code goes only when both go) |
| 1 + 2 | 5,611 / 4,431 | 197,566 / 166,845 | yes, 2.4 KB / 1.2 KB spare |
| 1 + 2 + 5 | 6,678 / 5,175 | 196,499 / 166,101 | yes |
| 1 + 4 + 5 (no analytics change, no menu) | 5,606 / 4,234 | 197,571 / 167,042 | yes, 2.4 KB / 1.0 KB spare |

Recommendation: 1 + 3 for headroom; 1 alone is not enough (gzip ~200,534).

## 5. Served brotli 201,891 vs 171,276 (possible improvement, not a bug)
- Our server does it: `server/index.ts:213` `compression()` (1.8.2), whose default brotli quality is 4 (`node_modules/compression/index.js:66`).
- Reproduced: compressing the live entry at q4 gives 197,371 B, exactly the served size. q5 185,012; q6 182,914; q9 180,293; q11 167,299.
- Response headers: `server: Google Frontend`, `via: 1.1 google` (Replit edge), no Cloudflare headers; the edge passes our encoding through. The app controls it.
- Options: precompress hashed assets at build (q11: entry -30 KB over the wire, no per-request CPU), or raise the quality to 5 or 6 (-12 to -14 KB; one-off timing of the entry 9 to 10 ms against 6 ms at q4, not load-tested). HTML must stay uncompressed (comment at `server/index.ts:205-212`).

Not done: mobile profile (held as asked).
