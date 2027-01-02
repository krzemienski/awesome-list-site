# Lane A results

| id | grade | cause | PR | head SHA | evidence | live check |
|---|---|---|---|---|---|---|
| E3 | FIXED (local) | conflicts judged on updatedAt alone | #637 | cca5b9ef6 | phase4/A/E3-before*, E3-after* | member suggests, admin toggles Featured, Approve 200; competing same-field edit still refused |
| E2 | FIXED (local) | editor sent every field back and the route wrote it unchecked (admin-content.ts PUT) | #644 | 83cbeab5b | phase4/A/E2-before*, E2-after* | after publish: change a description in a second tab while the editor is open; the first tab's save is refused and names it |
| E14 | FIXED (local) | finished scan did not invalidate the remediation query | #646 | ab25ddffe | phase4/A/E14-before*, E14-after* | after a scan the plan's scan number matches the cards without reload |
| E15 | FIXED (local) | pending list never refetched once a run stopped polling | #649 | ef2fde904 | phase4/A/E15-before*, E15-after* | after a real run the pending count matches the run view without reload (paid run) |
| H13 | FIXED (local) | PATCH updated a report whatever its status | #652 | a948d32b1 | phase4/A/H13-before*, H13-after* | handle a purpose-made member report from two tabs: second is refused |
| H5 | FIXED (local) | Delete guarded by the published count; server counts every status | #660 | bed43e7c9 | phase4/A/H5-before*, H5-after* | a level with only unpublished resources has Delete disabled |
| E8 | FIXED (local) | Users tab had no page clamp | #663 | fac84e241 | phase4/A/E8-before*, E8-after* | local only (deletes an account) |
| H12 | FIXED (local) | one selector list returned the Retry button first | #666 | 58811608f | phase4/A/H12-before*, H12-after* | local only (needs a failed request) |
| H21 | NOT REPRODUCED, closed | reopen sends no request, so the empty log is the server's real answer | none | - | phase4/A/H21-before* | none |

Test users (Clerk development): one member, <REDACTED> (to delete when the package ends).

## Cleanup (2027-01-02)

My one development Clerk user was deleted (DELETE 200, GET after 404). Its local rows in my scratch database were deleted: 1 user, 5 resource edits, 1 link report (resource 23), 49 view interactions. Both of my browser sessions were closed and the password file removed.
