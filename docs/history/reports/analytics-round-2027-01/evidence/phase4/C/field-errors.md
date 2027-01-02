# Errors real visitors hit, 12-05 to 01-01 (Replit Analytics)

## TypeError floods: already fixed
4 visits (/resource/189825 x3, /resource/189065 x1), 5,877 events within about 2 minutes each. No frame from our bundle; the thrower is unknown. All before the once-per-page-and-type guard (commit e5ae2d9b8, direct commit, no PR). 0 rejections in 60 s on production /resource/189825 today.

## /submit crashes, 12-27 03:45 and 06:44 UTC: fixed by #556
Reproduced on the build before it (417cffe61, local, Chrome 159): member over the weekly limit, "Submit for review" shows the notice, pressing again gives "Something went wrong on this page", console "TypeError: i is not a function". Cause: SubmissionHold's effect returned scrollIntoView's Promise, which React called as cleanup. Same steps on origin/main f63ad8934: notice stays, no error. No other effect returns scrollIntoView. Whether the two recorded visits took exactly this path is inferred (type, page, time before the merge at 14:36 UTC). Evidence: submit-crash-old-build-2.png.

## /resource/184937, 12-12: traced, not reproduced
The only throwing path in seo-content-templates at that date is a tag that is not a string reaching resourceFactsSummary. Today's page filters tags with uniqueTags (638048467), and this resource's tags are clean now. The old build was not driven.

## /api/home network
Passed to Lane F by the lead.
