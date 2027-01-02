# Checks behind IMPROVEMENTS.md

Each row was checked for: already built, rejected or retired, open issue restated, unmerged branch resubmitted.
Code: `git grep` / `git show` at origin/main `9c7f59491`. Live: signed-out GET on awesome.video, 2027-01-02. Production moved from `68bf81287` to `9c7f59491` during the checks.
Rejected list: `phase1/A/findings.md`. Issues #77, #281, #283, #302: as summarized there (the GitHub CLI failed on a certificate error in the sandbox, and the saved `issues.json` has titles only). Unmerged code: `git diff --stat origin/main...integration-r4`, plus the branch list in `phase1/A/findings.md`.

| # | What I looked at | Result |
|---|---|---|
| 1 | `server/index.ts:213,687`; grep for brotli/precompress in server, scripts, vite config; live size of the main script (197,110 bytes br now) | Not built. Not in any branch or issue. Level 11 size is Lane B's measurement, not repeated |
| 2 | `ResourceDetail.tsx` visit handler; every `visibilitychange` use in client/src; `ResourceTopNextSteps.tsx` | Return is used for analytics only. Differs from the unmerged phone rail, which moves the existing block |
| 3 | `catalog-contributions.ts` `refuseUnconfirmedEmail`; `SubmissionHold.tsx`; grep for email checks in `SubmitResource.tsx` | Panel appears only after a refusal. Readout supports it directly. No sign-in change |
| 4 | `shared/video-search-terms.ts`; live counts for 8 words | HLS and MoQ covered; HEVC, AVC, VVC and captions are not. Not the unmerged `resourceSearchFallback.ts` |
| 5 | `TAG_ALIASES` in `shared/tagNormalize.ts:43-70`; all resource ids of each tag compared live | Spellings such as h265 are joined; these pairs are not |
| 6 | `renderResourceBoot`, `home-ssr-data.ts`, early fetches in `client/index.html`, `TagLanding.tsx`; live timings | Tag and topic documents carry no list data for the app. Related-pool branch is a different change |
| 7 | grep of each field in client/src and the server page code; `publicResource.ts`; live answers measured as JSON text | Only the resource page and admin use the four fields. Cards use `ogTitle` and `urlScraped`, so those stay |
| 8 | Live documents for `/`, tag, resource, subcategory; grep for comment stripping | 8,645 bytes of comment lines in all four. Nothing strips them |
| 9 | `server/topicGuides.ts` and every use of `topicGuide`; `ResourceDetail.tsx` | Used by topic pages only. Builds on 75c17f9ad, does not repeat it |
| 10 | `traffic_hourly` schema, `clientClass`, `AudienceReport.tsx`; grep for referrer in server counters | No referrer recorded. Unmerged `crawlerClassifier.ts` was seen by name only, not read |
| 11 | Phone placement and consent sections of the readout; `docs/ANALYTICS.md` on what Replit receives | No such rule in the docs. Does not resubmit the phone rail itself |
| 12 | grep for stars, last push, license; metadata keys of 100 live GitHub resources | Read by research and GitHub sync code, never shown on public pages |
| 13 | `server/ai/searchGaps.ts`; grep for stored search words in server; `docs/ANALYTICS.md:805` | Three hand-typed gaps; the server stores no searches. Collecting search words is allowed today |
| 14 | Live facet counts; crawler text of `/resource/190152`; `SearchFilters.tsx:149`; `enrichmentSave.ts:92-118` | Shown and offered. Enrichment can fill it, but 99.5% are still empty |
| 15 | `readJourneyStepOrigin` use in `ResourceDetail.tsx`; live `/resource/185310`; steps of all five journeys | Journey is named only when arriving from it |
| 16 | `TagLanding.tsx` (no sort); `ResourceRepository.ts:99`; live order of three tags | Newest first. Search has ranking; tag pages don't use it |
| 17 | `ErrorPage.tsx:106-114`, `queryClient.ts:15`, `site-error-detail.ts` | Status only. Improves detail; the failures themselves are with the bug lanes |
| 18 | `operationalTelemetry.ts:93-108`, `logger.ts:331-342`; grep for event-loop measures | Job names can be logged already, so the row covers pauses and pool state only. Not #283 |
| 19 | `logSinkStorage.ts:6,44-60`; `admin-logs.ts:12,75` | One 7-day limit for everything. Related to #283 (logs) but not its parked Axiom step |
| 20 | grep for `content-visibility` in client/src; mobile profile table | Not used |
| 21 | `HomeSearch` in `HomePresentation.tsx:633-662`; `search-dialog.tsx` | Plain form. Not the retired category buttons |
| 22 | Buttons in `ResourceDetail.tsx`; `FavoriteRepository.ts`; `recommendationEngine.ts:333-335` | Two separate lists. No record of the owner ruling on it; App.tsx:1106 notes they are separate collections, so ask first |
| 23 | Live `/feed.xml`, `/rss`, `/atom.xml`, `/feed` (all 404); grep for feed types | Not built, not rejected |
| 24 | `JourneyDetail.tsx:217,622-638`; `guestBookmarks.ts` | Sign-in required. Guest pattern exists for bookmarks only |
| 25 | Live `/badge.svg`, `/badge` (404); grep for badge text | Only the awesome.re badge in our own README export |

## Considered and left out

- Stop counting the same error many times (4,221 events from 3 visits): visit-based figures already avoid it.
- Links to topic pages in the exported GitHub list: format rules for that list make the risk larger than the evidence (64 visits).
- Better missing-page help: all 625 missing-resource events had no referrer, so they are guessed or stale addresses.
- Email on approval: no figure supports it, and it sits close to the submit funnel.
- More topic guides: the nine have only just gone live; measure them first.

## Possible bugs, for the bug lanes

1. 100 of the 103 live resources with provider "unknown" have a github.com address, for example `/resource/192170`. The GitHub filter and its count miss them.
2. Resource pages publish `"provider":{"@type":"Organization","name":"Other"}` in their structured data (seen on `/resource/190152`). "Other" is our placeholder, not an organization.
3. Live search for "chroma key" falls back to spelling matches and returns 40 results led by "ABR Player Chrome" and "ChromeVideoCapture".
