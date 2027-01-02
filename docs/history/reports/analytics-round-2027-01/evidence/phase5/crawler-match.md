# Crawler version against browser version, production

**Result: this round caused no difference on any public page type it touched.** Two differences exist; both were there before the round.

## Versions read
| Run | `/api/version` | Addresses |
|---|---|---|
| Direct visit, `crawler-match-direct.*` | 5478872ae for every address | 38 |
| Same pages reached inside the app, `crawler-match-inapp.*` | 5478872ae for 17, then 88e599eb7 for 19 (release 21 went out during it) | 36 (not the two removed pages) |
| Repeat on release 21, `crawler-match-release21.*` | 88e599eb7 for every address | 16 |
Start of the work (first trial reads only): 877f3e8d9. End: 88e599eb7.

## Differences
| Address | Crawler HTML | Browser | At 68bf81287? | Caused by |
|---|---|---|---|---|
| `/?tags=hevc` | plain home page: h1 "Awesome Video Resources", 9 category counts for the whole catalog, no resources | h1 "~/awesome.video Awesome Video Resources", "127 match this filter", 5 resources, filtered counts | Yes, by reading the code: the home part of `server/og-middleware.ts` has no change in this round | none of this round. Both versions name `/` as canonical, so search engines are pointed at the plain page, and `/` itself matches |
| 30 pages reached by a link inside the app | JSON-LD present | no JSON-LD | Yes: `client/src/components/layout/SEOHead.tsx` is unchanged, and it removes the server's JSON-LD on purpose when the address changes | none of this round. A direct visit, which is what a crawler does, keeps it |

## What the round touched (git diff 68bf81287..origin/main) and what was read
| Page type | Changes | Addresses | Differences from this round |
|---|---|---|---|
| Home | #657 | `/`, `/?tags=hevc` | 0 |
| Category | `TaxonomyListing.tsx` (#647, topic guides) | 3, two of them with `?page=` | 0 |
| Subcategory | topic guides 75c17f9ad | 8: all five guide pages, two with `?page=2` | 0 |
| Sub-subcategory | topic guides 75c17f9ad | 7: all four guide pages, two with `?page=2`, one filtered | 0 |
| Tag | only shared code | 3, one with `?page=2` | 0 |
| Resource | #625, #634, #643, #648, #665 | 4: two with provider GitHub (one is a github.io address), two with provider Other | 0 |
| Removed resource | #623 | `/resource/185037`, `/resource/186627`: 410 in both | 0 |
| Search | #648 and load-error fixes | 4, two with `?page=2` | 0 |
| Journeys | #651, #655, #658 (member data only) | `/journeys`, `/journey/10`, `/journey/6` | 0 |
| Sign-in | #661, #675 | `/sign-in`, `/sign-up` | 0 |

## Compared on each address
Status; `Cache-Control` (`no-store` on all, including the 410s); title; description; robots; canonical; prev and next links; og title, description, address and image; h1; every JSON-LD field;
listed resources, their names and their order; total, page number, topic counts; resource facts; guide heading, text and picks.

- JSON-LD was also held against the visible page: name, address, total and the order of the 24 items agree on every listing. Where the JSON-LD description is longer than the meta description, the meta one is the same text cut short.
- The guides show on page 1 only, in both versions, with 5 or 6 picks each.
- Provider "Other" is no longer published as an organisation (#643); "GitHub" is.

## Method
Crawler: curl with a Googlebot user agent. Browser: system Chrome, 1440 px, after the server's holding copy is gone. Only GET requests to awesome.video were allowed; every other host was blocked and the page tried no
write. The two removed addresses were already on record in phase1. Control: comparing each of five pages with the wrong browser page gave 56 differences, so the comparison does see them.
"DIFF all: 8 | 64" for `/sub-subcategory/hls?tags=m3u8` in the text files is my parser, not the site: the page says "8 of 64 resources match", the crawler HTML "showing 1–8 of 8", and both list the same 8.

UNVERIFIED: phone width; the crawler HTML at 68bf81287 was not rebuilt, the "already there" column is from the code; pages outside the list above.
