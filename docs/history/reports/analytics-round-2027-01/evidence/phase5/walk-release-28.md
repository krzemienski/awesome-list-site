# Walk after release 28, read only (2027-01-02)

Findings: none.

Revision: the graded run (`walk-release-28-run2/`) ran from 10:08Z to 10:15Z on 951999700 (#676, which went live during the first try); the Chrome log shows the same value before and after. The first try (captures and `chrome.log` in `walk-release-28/`) started on b4a21439a, ended on 951999700 and had three wrong selectors; it is not graded.

Covered at 390 and 1440:
- Chrome, signed out (`chrome.log`): home; category Players & Clients with filter (format Library at 1440, kind Tools & SDKs at 390), sort Name A-Z, page 2; Back after scrolling to 1600 (restored to 1600); subcategory mobile-web-players; tag ffmpeg; resource 192086 (Visit "View on GitHub", related links, Share); palette "ffmpeg"; search typo "ffmpge" (offers FFmpeg) and no result; journeys, journey 6; advanced; about; submit (open only); removed 186627 (410 page); unknown address (404 page); theme settings, Geist on five pages, then back to Editorial · Crimson; OS light preference.
- Share (`walk-release-28-share.mjs`, `share.log`): with the system share sheet removed, the link is copied and "Link copied" shows. With `navigator.share` present the system sheet itself was not seen.
- WebKit 27.2, signed out (`webkit.log`): home, category, resource, search.
- Member r0041-member, own tab, open only (`member.log`): bookmarks, profile, contributions, notifications. The session is back to its one tab.

Results: no sideways scroll on any page; no page errors; no failed request other than the ones the walk blocked itself. Console lines are `net::ERR_FAILED` from blocked third-party hosts (images, analytics) plus the expected 410 and 404. Screenshots were looked at on contact sheets; 12 pages compared side by side with phase 1 captures show the same layout apart from the consent banner.

Blocked in the browser, so nothing was written: `POST /api/telemetry/dead-link` on the unknown address; `POST /api/recommendations` on the member profile. The profile's "latest refresh failed, showing saved results" notice therefore comes from the walk, and the refresh itself was not checked.

Limits: the app has no light theme (both design systems are dark, and an OS light preference changes nothing). Only home, category, resource and search were driven in WebKit. No real Safari or phone.

Do not archive these three files from `walk-release-28-run2/`: `member-390-profile.png` and `member-1440-profile.png` show the audit member's address, and so does `member-1440-profile-masked.png` (its mask was placed wrong). The usable copies are `member-390-profile-masked.png` and `member-1440-profile-masked-2.png`. A command that would have deleted the unmasked files and renamed over the wrong copy was refused by the no-overwrite hook (T16), so all are left in place.
