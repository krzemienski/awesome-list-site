# R5 production probes (read-only, GET only)

Run 2026-11-08 ~14:20-14:50Z against https://awesome.video (live revision `bfd08f7a90680da0133d2af1c7dd23218c430806`, from `GET /api/version`).
Signed in once as the audit admin in isolated context `probe-r5`. All data calls were `fetch(url,{credentials:"include"})` GETs. Emails redacted as `<redacted>`.
Raw JSON: `/Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/probes/`

Route parameters (read from `origin/main`):
- `GET /api/admin/logs?since=&until=&level=&area=&q=&limit=` (`server/routes/domains/admin-logs.ts:161`). Window <= 7 days, limit <= 2000, 200-object scan cap; truncated results carry `nextUntil`. I paged with `nextUntil` and every final page had `truncated:false`, `failedReads:0`.
- `GET /api/admin/resources?status=&page=&limit<=100` (`admin-content.ts:1027`).
- `GET /api/admin/audit-logs?resourceId=&limit<=500` (`admin-content.ts:445`).

## Fact 1. D2 backup failure cause

Verdict: the cause is NOT recoverable from production logs. The two failure records carry no error text, no `code`, no `cause` and no `stack`. They show the failure happened BEFORE `createDatabaseBackup` started. What can be said is a stage and a cause category (see "Inference").

Raw records. These are every record in areas `scheduled-backup`, `backup-scheduler`, `backup` in the two windows (requests and bodies: `d2-backup-logs.json`). The `backup` area has 0 records in both windows.

Failure 1:
```
{"_time":"2026-11-07T11:05:17.930Z","level":"error","area":"scheduled-backup","message":"Scheduled backup failed","instance":"awesome-list-site.replit.app-4e7de364","deployment":"production","job":"database-backup","jobId":"scheduler","fields":"{\"errorClass\":\"Error\"}"}
{"_time":"2026-11-07T11:05:19.130Z","level":"info","area":"backup-scheduler","message":"Scheduled backup check finished","instance":"awesome-list-site.replit.app-4e7de364","deployment":"production","fields":"{\"status\":\"error\"}"}
```
Failure 2:
```
{"_time":"2026-11-07T12:35:18.196Z","level":"error","area":"scheduled-backup","message":"Scheduled backup failed","instance":"awesome-list-site.replit.app-4e7de364","deployment":"production","job":"database-backup","jobId":"scheduler","fields":"{\"errorClass\":\"Error\"}"}
{"_time":"2026-11-07T12:35:18.198Z","level":"info","area":"backup-scheduler","message":"Scheduled backup check finished","instance":"awesome-list-site.replit.app-4e7de364","deployment":"production","fields":"{\"status\":\"error\"}"}
```
Fields the records carry: `_time, level, area, message, instance, deployment, job, jobId, fields`. There is no `err`, `code`, `cause` or `stack` key.

Records just before (all areas, 60 s windows, `d2-context-logs.json`):
- Before failure 1 (11:04:30-11:05:17): only `GET /` slow query, `GET /resource/186984` 404, `GET /api/notifications`, and two `ops` "Slow database query" records (`command:update ms:900`, then `ms:2200` at 11:05:22). There is NO "Database backup started" and NO "Backup lock connection error".
- Before failure 2 (12:34:30-12:35:18): health/ready, admin/logs, a "Digest cycle" and "Contact retention purge" pair at 12:35:07-12:35:08, `GET /api/notifications`. There is NO "Database backup started" and NO "Backup lock connection error".
- `q=backup` and `q=lock` over both full 15 min windows return only the two failure records and their `check finished` partners (`q=lock` returns 0).

Where the failure sits (code, `origin/main`):
- `server/backup/scheduledBackup.ts:116-137` (`runScheduledBackupIfDue`) wraps lock connect, `pg_try_advisory_lock`, and `backupIfDue()` in one try/catch. The catch logs `"Scheduled backup failed"` and returns `{status:"error"}`. `{status:"locked"}` is returned for "busy" cases, so these were not busy cases.
- `server/backup/databaseBackup.ts:401` logs `"Database backup started"` inside `createDatabaseBackup`, after `resolveStorage()`.
- The `backup` area has no record in either window, so `createDatabaseBackup` never reached line 401.
- Inference (not proven): the throw came from one of (a) `lockClient.connect()` / the lock query (5 s `connectionTimeoutMillis`), (b) `listDatabaseBackupsDetailed()` (private storage list), or (c) `resolveStorage()` / `runHeavyWork` before line 401. The 'error' handler `"Backup lock connection error"` did not fire, which weakens a mid-session connection drop. Both failures coincide with `Slow database query` / DB latency in the nearby records (the `ops` slow-query records at 11:04-11:05), which fits (a) timing out, but that is not shown.
- Why the message is missing: the deployed build on 2026-11-07 logged only `errorClass`. Current `origin/main` `emit()` (`server/lib/logger.ts`) would add `err`/`code`/`cause` and a `stack` for an Error argument, so the logging was improved after that build, or the Error argument was dropped. I did not diff the deployed build against `origin/main`.

Recovery evidence (audit log `database.backed_up`, `d2-backup-audit.json`, 13 rows):
- Manual (`POST /api/admin/database-backups`) backups succeeded on 2026-11-07 at 02:50, 02:56, 03:04, 03:17, 03:25, 04:45, 04:48, 13:48 (all 42 tables).
- First and only scheduled success: `2026-11-08T14:10:34Z`, backup `20261108T141011Z-3c460567`, 43 tables, 112858 rows, `scheduled:true`. Logs: `Database backup started` 14:10:11.989Z (`job database-backup`, `jobId scheduler`), `finished` 14:10:34.607Z (22476 ms), `Scheduled backup check finished {"status":"created"}`.
- The 7-day scan with `q=backup` (`d2-scheduled-backup-7d.json`, 180 records, 20 pages) shows exactly two scheduler failures in the retained window (11:05Z and 12:35Z on 11-07), plus `locked` results at 03:02Z and 23:22Z on 11-07. Retained logs start 2026-11-07T02:45Z.

## Fact 2. `GET /api/awesome-list/listing` 404s

Limit of the evidence: the access-log record has NO query string, NO user agent, no client class. It carries only `status, ms, group, rid`. So (level, slug) cannot be read from the log. I recovered them by correlation (details below). The server route is `server/routes/domains/export-link-health.ts:1727`.

Counts (`listing404-raw.json`, `listing404-7d.json`):
- Since 2026-11-07T21:00Z: 197 records for the listing path: 146x200, 46x304, 3x404, 2x400. So only 3 404s exist from 21:00Z onward, below the 20 requested. Times: 21:22:08.908Z, 21:22:09.053Z, 21:23:52.528Z.
- To get at least 20 samples I widened to the whole retained 7 days (since 11-07T02:45Z): 75 404s and 7 400s (`listing404-7d.json`). The 404s cluster at 09:47-09:48, 10:45, 13:37-13:38, 14:04-14:05, 15:31, 16:16, 17:51-18:03, 21:22-21:23 on 2026-11-07.

How (level, slug) was recovered:
- Each listing 404 follows within about 0.15 s of an SSR page `GET /category|subcategory|sub-subcategory/<slug>` 404, or of a `contributions:dead-link path="/..."` record (`taxonomy-404-pages-7d.json`, `listing404-neighbors.json`). 70 of 75 pair with a page 404; the other 5 pair with a dead-link record, or are unexplained (15:31:38).
- Example (21:22:08): `GET /category/zz-nope` 404 at 21:22:08.756Z, then listing 404 at 21:22:08.908Z and 21:22:09.053Z.

Classification by distinct (level, slug). Live check = `curl .../api/awesome-list/listing?level=<l>&slug=<s>&page=1`. Nav check = `grep` of `GET /api/awesome-list/nav` JSON (`listing-live-check.txt`, `nav.json`).

| level | slug | listing 404 records | live listing | slug in nav | class |
|---|---|---|---|---|---|
| category | no-such-cat | 24 | 404 | no | junk (QA probe) |
| category | nope | 6 | 404 | no | junk |
| category | zz-nope | 2 | 404 | no | junk |
| category | zz-nope-resil | 2 | 404 | no | junk |
| subcategory | no-such-sub-zz | 8 | 404 | no | junk |
| subcategory | nope | 6 | 404 | no | junk |
| subcategory | qa-audit-nonexistent | 4 | 404 | no | junk |
| sub-subcategory | no-such-ssub-zz | 8 | 404 | no | junk |
| sub-subcategory | nope | 6 | 404 | no | junk |
| sub-subcategory | qa-audit-nonexistent | 4 | 404 | no | junk |
| subcategory | hevc | 1 (17:51:57Z) | 404 | exists only as a sub-subcategory (encoding-codecs / codecs) | wrong level, no link on site |
| subcategory | av1 | 2 (17:52:09Z, 18:03:42Z) | 404 | sub-subcategory only | wrong level, no link on site |
| subcategory | hls | 1 (21:23:52Z) | 404 | sub-subcategory only (protocols-transport / adaptive-streaming) | wrong level, no link on site |
| unknown | unknown | 1 (15:31:38Z) | n/a | n/a | unexplained: no page 404 and no dead-link near it; preceded by two 400s at 15:31:28 and followed by `/api/public/*` calls, so an API probe sequence |

Counts: 10 junk pairs (70 records), 3 wrong-level pairs (4 records: hevc 1, av1 2, hls 1), 1 unexplained record. 70 + 4 + 1 = 75.
- Stale link on the site: 0. `/category/encoding-codecs`, `/sub-subcategory/{av1,hevc,hls}`, `/subcategory/{next-generation-codecs-av1-vvc,hls-tools}`, `/category/protocols-transport` and `/` contain no `href="/subcategory/{av1,hevc,hls}"`, and `sitemap.xml` lists only `/sub-subcategory/{av1,hevc,hls}` (`stale-link-check.txt`).
- Now resolves: 0 of the 404 pairs resolve through the API as requested. Through the page, `GET /subcategory/{av1,hevc,hls}` now returns `301` to `/sub-subcategory/<slug>`, so the page-level case is fixed. The API with the wrong level still 404s, which is correct behaviour for a wrong level.
- Dead-link telemetry (`contributions:dead-link`) also holds `path="/categorys"` x3 (17:44Z), which is not a listing 404.
- Side finding: 256 `GET /category|subcategory|sub-subcategory/*` page requests returned 503 during the 2026-11-07T22:xx hour (`taxonomy-404-pages-7d.json`). Not investigated.

## Fact 3. Archived resources

(a) Total archived: **58**. Request `GET /api/admin/resources?status=archived&limit=100&page=1`, `total:58`, `totalPages:1` (`archived-resources.json`). The 27 ids in the B5 ledger (`git show origin/main:reports/prod-ops-2026-11-06/evidence/verified-20261107/b5-dedupe-ledger.jsonl`, 27 lines, key `archived`) are all still archived. **31 archived ids are not in the B5 ledger**, including 190709 and 185508.

(b) Audit reasons for the 31 non-B5 ids. Request `GET /api/admin/audit-logs?resourceId=<id>&limit=500` for each (`archived-audit-logs.json`). Result: no reason names a kept or duplicate resource id or URL. Zero of 31 have a documented kept row.
- 28 ids were archived by the link-health job (`performedBy:null`): note text is `link-health job <14|15|16>: archive. Dead in 2 consecutive scans over 24 h (<HTTP 404 | HTTP 410 | HTTP 405 | DNS lookup fails | connection refused>)`. Job 14 = 2026-11-06T12:06Z (23 ids), job 15 = 2026-11-07T11:56Z (186627), job 16 = 2026-11-08T12:11Z (185053). Each also shows `changes:{status:"archived",previousStatus:"approved"}`. Ids 190625-190709 also have an `approved` row. 190709: job 14, `DNS lookup fails`, archived 2026-11-06T12:06:36Z. 185508: job 14, `HTTP 404`, archived 2026-11-06T12:06:13Z.
- 3 ids (188960, 190094, 190647) were archived by a human admin, `performedBy d460f5e7-a085-4083-96a2-2f20dc9315c4`, 2026-11-03T17:19:29-31Z. Their note is only `"Resource updated by admin"` and `changes` is only the status change. No reason, no kept id.
- Performer role: the audit API returns only `performedBy` (user id) and `performedByEmail`, no role field. I could not resolve the role of `d460f5e7-...` (`/api/admin/users?q=d460f5e7` returned no match). UNKNOWN.

(c) Candidates, same URL after normalisation (lowercase host, no `www.`, no trailing slash, tracking params and fragment dropped, scheme ignored, `web.archive.org/web/<ts>/` unwrapped). Compared against all 4063 approved resources (`archived-url-candidates.json`): **0 matches for all 58 archived rows**, including the 27 B5 rows, so URL equality is not how B5 paired rows (e.g. pair 1 archived 184997 `github.com/inka-pallycon/html5-player-drm-samples`, kept 189438).

Weaker candidates, same normalised title only, NOT a mapping (`archived-title-candidates.json`): 5 of the 31.
- 190692 CTA-5006 CMSD -> approved 188738 (`shop.cta.tech/products/cta-5006`)
- 190640 The Video Insiders -> approved 190688 (`thevideoinsiders.com`), 185847 (`thevideoinsiders.simplecast.com/episodes`)
- 190635 libebur128 -> approved 186382 (`github.com/jiixyj/libebur128`)
- 190094 Secure the Stream... -> approved 189979 (`dl.acm.org/doi/10.1145/3712676.3714450`; same DOI as 190094's `doi.org/10.1145/3712676.3714450`)
- 188960 Fastly Streaming configuration guidelines -> approved 188734 (`fastly.com/documentation/guides/full-site-delivery/video/streaming-configuration-guidelines/`; title differs slightly, matched after punctuation folding)

The other 26 have no same-URL and no same-title approved row.

### All 58 archived rows
`id | status changed | in B5 ledger | title | url`
184997 | 2026-11-07T03:17:09 | yes | PallyCon Multi-DRM Integration Samples | https://github.com/inka-pallycon/html5-player-drm-samples
185053 | 2026-11-08T12:11:53 | NO | End-to-End Guidelines for UHD Phase A Implementation | https://web.archive.org/web/20260113061642/https://ultrahdforum.org/phasea-guidelines-description/
185112 | 2026-11-07T03:17:26 | yes | OvenPlayer | https://github.com/airensoft/ovenplayer
185508 | 2026-11-06T12:06:14 | NO | Vantage Transcode | https://www.telestream.com/vantage/transcode/
185575 | 2026-11-07T03:17:28 | yes | HLS Downloader Chrome Extension | https://github.com/puemos/hls-downloader-chrome-extension
185596 | 2026-11-07T03:17:29 | yes | Subsync | https://github.com/smacke/subsync
185667 | 2026-11-07T03:17:32 | yes | Rooibos (georgejecook) | https://github.com/georgejecook/rooibos
185751 | 2026-11-07T03:17:34 | yes | Hlsdownloader (nmrony) | https://github.com/nmrony/hlsdownloader
185778 | 2026-11-07T03:17:35 | yes | Python Mpegdash | https://github.com/caststack/python-mpegdash
185932 | 2026-11-07T03:17:37 | yes | Python FFmpeg Video Streaming (aminyazdanpanah) | https://github.com/aminyazdanpanah/python-ffmpeg-video-streaming
186216 | 2026-11-07T03:17:38 | yes | Mixwave | https://github.com/matvp91/mixwave
186217 | 2026-11-07T03:17:40 | yes | Video Transcoding | https://github.com/donmelton/video_transcoding
186237 | 2026-11-07T03:17:42 | yes | Av1an | https://github.com/master-of-zen/Av1an
186316 | 2026-11-07T03:17:44 | yes | ThreeFive SCTE35 | https://github.com/futzu/scte-35_threefive
186325 | 2026-11-07T03:17:45 | yes | React Native Video | https://github.com/react-native-video/react-native-video
186340 | 2026-11-07T03:17:47 | yes | gortsplib | https://github.com/aler9/gortsplib
186341 | 2026-11-07T03:17:48 | yes | mp4ff | https://github.com/edgeware/mp4ff
186350 | 2026-11-07T03:17:50 | yes | OvenMediaEngine | https://github.com/AirenSoft/OvenMediaEngine
186450 | 2026-11-07T03:17:52 | yes | Shaka Packager | https://github.com/google/shaka-packager
186598 | 2026-11-07T03:17:53 | yes | mpv.net | https://github.com/stax76/mpv.net
186618 | 2026-11-07T03:17:55 | yes | oneVPL (oneAPI Video Processing Library) | https://github.com/oneapi-src/oneVPL
186624 | 2026-11-07T03:17:56 | yes | RIFE (AI Frame Interpolation) | https://github.com/hzwer/arXiv2020-RIFE
186627 | 2026-11-07T11:56:19 | NO | Kaltura Community Edition | https://github.com/kaltura/server
188052 | 2026-11-07T03:17:58 | yes | codem-isoboxer — Browser ISOBMFF Box Parser | https://github.com/madebyhiro/codem-isoboxer
188109 | 2026-11-07T03:18:00 | yes | Revideo — Programmatic Video via Motion Canvas | https://github.com/redotvideo/revideo
188227 | 2026-11-07T03:18:02 | yes | HydraSRT | https://github.com/abc3/hydra-srt
188393 | 2026-11-06T12:06:15 | NO | pro_video_player — cross-platform Flutter HLS/DASH player | https://github.com/vitormf/pro_video_player
188700 | 2026-11-06T12:06:16 | NO | Riding the Dragon — Vimeo's Falkor Transcoding Infrastructure Rebuild | https://medium.com/vimeo-engineering-blog/riding-the-dragon-e328a3dfd39d
188749 | 2026-11-07T03:18:04 | yes | threefive (SCTE35_threefive) — Maintained SCTE-35 Parser/Encoder | https://github.com/superkabuki/SCTE35_threefive
188960 | 2026-11-03T17:19:31 | NO | Fastly — Streaming configuration guidelines | https://docs.fastly.com/en/guides/streaming-configuration-guidelines
189251 | 2026-11-07T03:18:05 | yes | DRMSense | https://github.com/avikekk/DRMSense
189488 | 2026-11-06T12:06:17 | NO | There and Back Again: DRM at Vimeo | https://medium.com/vimeo-engineering-blog/there-and-back-again-drm-at-vimeo-02caa3d85c1b
189495 | 2026-11-07T03:18:07 | yes | WebAV | https://github.com/hughfenghen/WebAV
189549 | 2026-11-07T03:18:08 | yes | Vship (Vapoursynth-HIP-SSIMU2) | https://github.com/Line-fr/Vapoursynth-HIP-SSIMU2
190030 | 2026-11-06T12:06:17 | NO | MPEG Immersive Video (MIV) Documents | https://mpeg-miv.org/index.php/mpeg-documents/
190094 | 2026-11-03T17:19:30 | NO | Secure the Stream, Not the Hosts: Attribute-Based Encryption for DRM E | https://doi.org/10.1145/3712676.3714450
190625 | 2026-11-06T12:06:18 | NO | MPEG Enhanced Compression Model (ECM) | https://github.com/MPEGGroup/ECM
190626 | 2026-11-06T12:06:19 | NO | JPEG AI reference software | https://github.com/InterDigitalInc/JPEGAI
190627 | 2026-11-06T12:06:20 | NO | OpenJXS | https://github.com/InterDigitalInc/OpenJXS
190633 | 2026-11-06T12:06:21 | NO | Neural Video Compression with Diverse Contexts (CVPR 2024) | https://openaccess.thecvf.com/content/CVPR2024/papers/Li_Neural_Video_Compression_with_Diverse_Contexts_CVPR_2024_paper.pdf
190635 | 2026-11-06T12:06:22 | NO | libebur128 | https://libebur128.github.io/
190640 | 2026-11-06T12:06:23 | NO | The Video Insiders | https://www.streamingmediablog.com/the-video-insiders/
190647 | 2026-11-03T17:19:29 | NO | Optimizing video delivery and cache efficiency with Fastly | https://www.fastly.com/blog/optimizing-video-delivery-and-cache-efficiency
190650 | 2026-11-06T12:06:24 | NO | HbbTV Specification (2024-11-12) | https://www.hbbtv.org/wp-content/uploads/2024/11/HbbTV_Specification_2024-11-12.pdf
190659 | 2026-11-06T12:06:25 | NO | IETF Media over QUIC Transport | https://github.com/ietf-wg-moq/moq-transport
190675 | 2026-11-06T12:06:26 | NO | ITU-T P.1204.3 reference software | https://github.com/Telecommunication-Telemedia-Assessment/p1204_3
190676 | 2026-11-06T12:06:28 | NO | Video Complexity Analyzer (VCA) | https://github.com/VCA-TUWien/VCA
190678 | 2026-11-06T12:06:30 | NO | DASH-IF IOP (CTA-WAVE) | https://github.com/cta-wave/dash-industry-forum-IOP
190683 | 2026-11-06T12:06:31 | NO | MP4Box DASH Options (GPAC wiki) | https://wiki.gpac.io/MP4Box/MP4Box-DASH-Options/
190684 | 2026-11-06T12:06:31 | NO | L-SMASH official site | https://l-smash.github.io/lsmash/
190691 | 2026-11-06T12:06:32 | NO | MP4Box DASH packaging guide (gpac.io) | https://gpac.io/mp4box/mp4box-dash-options/
190692 | 2026-11-06T12:06:32 | NO | CTA-5006 Common Media Server Data (CMSD) specification | https://cdn.cta.tech/cta/media/media/pdfs/cta-5006-final.pdf
190693 | 2026-11-06T12:06:33 | NO | hls.js API reference — CMCD configuration | https://docs.video-dev.org/hls.js/api-docs/hls.html
190694 | 2026-11-06T12:06:34 | NO | OvenMediaEngine REST API — Statistics | https://airensoft.gitbook.io/ovenmediaengine/rest-api/statistics
190697 | 2026-11-06T12:06:34 | NO | EBU-TT-D | https://github.com/ebu/ebu-tt-d
190700 | 2026-11-06T12:06:35 | NO | Unified Packager | https://www.unified-streaming.com/products/packager
190704 | 2026-11-06T12:06:35 | NO | Debugging a Google Cast Web Receiver | https://developers.google.com/cast/docs/web_receiver/debugging
190709 | 2026-11-06T12:06:36 | NO | DASH-IF IOP Part 6: Content Protection and Security | https://dashif-documents.azurewebsites.net/Guidelines-Security/master/Guidelines-Security.html
