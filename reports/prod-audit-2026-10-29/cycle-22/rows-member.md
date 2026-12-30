| ID | Lane | Surface | Interaction | Trigger | API dependency | Priority (P0/P1/P2) |
|---|---|---|---|---|---|---|
| C6-PC-007 | ux-public-core | Account menu, member | Open Profile, Bookmarks, Notifications, Settings, Theme, conditional Admin, Sign out | /api/notifications?limit=50 | P2 |
| C6-MB-001 | ux-member | Sign-in/guest merge | Sign in with on-device saves, duplicates, missing and failing resources | UI/client state; no direct API named | P2 |
| C6-MB-002 | ux-member | `/profile` tabs | Switch Overview, Favorites, Bookmarks, Submissions, Security and Back/Forward | UI/client state; no direct API named | P0 |
| C6-MB-003 | ux-member | Profile display name | Open editor, submit empty/invisible/valid names, cancel and save | /api/user/profile | P2 |
| C6-MB-004 | ux-member | Profile session controls | Open Settings, Sign out and Sign out all devices with confirm/cancel | UI/client state; no direct API named | P2 |
| C6-MB-005 | ux-member | Profile overview | Inspect progress, streak, current path and estimated time | /api/user/progress, /api/user/journeys | P2 |
| C6-MB-006 | ux-member | Continue preview | Open dashboard, Resume, open recent or Explore journeys | /api/user/continue-learning | P2 |
| C6-MB-007 | ux-member | Profile recommendations | Refresh, open cards and feedback, open hidden restore | UI/client state; no direct API named | P0 |
| C6-MB-008 | ux-member | Favorites tab | Add/remove favorite, open title/external and recover empty/error | /api/favorites/:id | P2 |
| C6-MB-009 | ux-member | Profile bookmarks tab | Remove/edit notes, open title/external and recover empty/error | UI/client state; no direct API named | P2 |
| C6-MB-010 | ux-member | Submissions summary | Open contribution dashboard | /api/user/contributions?limit=1 | P2 |
| C6-MB-011 | ux-member | Account security | Open Manage account security | UI/client state; no direct API named | P0 |
| C6-MB-012 | ux-member | API keys create/reveal | Name key, choose expiry, create, copy and dismiss secret | /api/user/api-keys | P2 |
| C6-MB-013 | ux-member | API keys list/revoke | Inspect empty/populated/expired keys, cancel/confirm revoke and handle error | /api/user/api-keys, /api/user/api-keys/:id | P2 |
| C6-MB-014 | ux-member | Account deletion | Open/cancel/confirm deletion request and handle failure | /api/user/deletion-request | P2 |
| C6-MB-015 | ux-member | Deletion withdrawal | Withdraw pending request | /api/user/deletion-request | P2 |
| C6-MB-016 | ux-member | `/bookmarks` summary | Use Active, Saved, Watch next, In progress, Done and Archived cards | /api/bookmarks | P0 |
| C6-MB-017 | ux-member | Collection filtering | Use All saved, individual collection and mobile Collection select | UI/client state; no direct API named | P0 |
| C6-MB-018 | ux-member | Collection create/rename | Create, rename, submit blank and cancel | /api/collections, /api/collections/:id | P0 |
| C6-MB-019 | ux-member | Collection reorder | Move collections up/down including edges | /api/collections/reorder | P0 |
| C6-MB-020 | ux-member | Collection archive/restore | Archive and restore selected collection | /api/collections/:id | P0 |
| C6-MB-021 | ux-member | Collection sharing | Publish link, copy link and unpublish | /api/collections/:id/publish | P0 |
| C6-MB-022 | ux-member | Collection deletion | Open/cancel/confirm delete | /api/collections/:id | P0 |
| C6-MB-023 | ux-member | Library filters | Change Queue status, Visibility and Sort | UI/client state; no direct API named | P0 |
| C6-MB-024 | ux-member | Bookmark selection | Select all shown and individual cards; clear selection | UI/client state; no direct API named | P0 |
| C6-MB-025 | ux-member | Bulk queue status | Choose status and Apply | /api/bookmarks/bulk | P2 |
| C6-MB-026 | ux-member | Bulk Move to collection | Choose destination and Move | UI/client state; no direct API named | P0 |
| C6-MB-027 | ux-member | Bulk personal tags | Add and Remove same tag | UI/client state; no direct API named | P2 |
| C6-MB-028 | ux-member | Bulk archive/restore | Archive active selections and restore archived selections | UI/client state; no direct API named | P0 |
| C6-MB-029 | ux-member | Bookmark notes | Open Note, edit ≤500 chars, save and cancel | /api/bookmarks/:id | P0 |
| C6-MB-030 | ux-member | Bookmark card actions | Change queue status, archive/restore, and use resource title/details/external/favorite/bookmark | UI/client state; no direct API named | P0 |
| C6-MB-031 | ux-member | Library states | Exercise loading, error/Retry, offline, empty library, empty collection and no matches | UI/client state; no direct API named | P2 |
| C6-MB-032 | ux-member | Guest-to-member library | Reach cap, go offline, then sign in and inspect merged library | UI/client state; no direct API named | P2 |
| C6-MB-033 | ux-member | Journey listing enrollment | Start fresh journey from listing | /api/journeys/:id/start | P0 |
| C6-MB-034 | ux-member | Journey detail enrollment | Start fresh journey from detail | UI/client state; no direct API named | P2 |
| C6-MB-035 | ux-member | Journey completion state | Complete all steps and undo every step | UI/client state; no direct API named | P0 |
| C6-MB-036 | ux-member | Continue-learning flows | Resume, open recent and suggested content | UI/client state; no direct API named | P0 |
| C6-MB-037 | ux-member | Helpful feedback | Select/deselect Helpful and trigger save failure | UI/client state; no direct API named | P2 |
| C6-MB-038 | ux-member | Not for me / Already know | Apply both states, reload and inspect recovery | UI/client state; no direct API named | P0 |
| C6-MB-039 | ux-member | Hide feedback | Hide, Undo immediately and Restore later | UI/client state; no direct API named | P0 |
| C6-MB-040 | ux-member | Recommendation preferences | Edit preferences and refresh results | UI/client state; no direct API named | P0 |
| C6-MB-041 | ux-member | `/contributions` filters | Search, filter type/status, and sort | /api/user/contributions | P0 |
| C6-MB-042 | ux-member | Contribution cards | Expand edit changes, open submitted URL/public resource, inspect rejected/superseded states | UI/client state; no direct API named | P0 |
| C6-MB-043 | ux-member | Contribution withdrawal | Open/cancel/confirm withdraw and handle 409 | /api/user/contributions/:kind/:id/withdraw | P0 |
| C6-MB-044 | ux-member | Contribution states | Use pagination and render loading, error, offline, no contributions and no matches | UI/client state; no direct API named | P2 |
| C6-MB-045 | ux-member | `/submit` form fields | Edit title, URL, description, category, subcategory, sub-subcategory and tags | UI/client state; no direct API named | P2 |
| C6-MB-046 | ux-member | Submit URL checks | Enter duplicate, reserved, malformed and server-rejected URLs | /api/resources/check-url | P2 |
| C6-MB-047 | ux-member | Submit draft/cancel | Restore draft, edit across tabs, Cancel and confirm/keep editing | UI/client state; no direct API named | P0 |
| C6-MB-048 | ux-member | Submit success | Submit valid resource and open contributions | /api/resources | P0 |
| C6-MB-049 | ux-member | Submit auth states | Load while auth pending/failing/signed out and retry auth | UI/client state; no direct API named | P2 |
| C6-MB-050 | ux-member | Populated notification inbox | Open each notification kind and Mark read | /api/notifications?limit=50 | P0 |
| C6-MB-051 | ux-member | Inbox bulk/states | Mark all read and exercise empty, loading, error/offline and mutation failure | /api/notifications/read-all | P2 |
| C6-MB-052 | ux-member | Notification preferences | Toggle Email digest/In-app and three sections; change cadence/timezone | /api/notification-preferences | P2 |
| C6-MB-053 | ux-member | Pause/resume notifications | Pause for 7 days and Resume now | UI/client state; no direct API named | P0 |
| C6-MB-054 | ux-member | Unsubscribe all | Disable both channels in one quick action | /api/notification-preferences | P0 |
| C6-MB-055 | ux-member | Save choices | Save valid changes and trigger server failure | UI/client state; no direct API named | P2 |
| C6-MB-056 | ux-member | Digest preview | Open preview links and render loading/error/empty | /api/digests/preview | P2 |
| C6-MB-057 | ux-member | Digest unsubscribe link | GET token page then POST confirmation; revisit used/invalid link | UI/client state; no direct API named | P0 |
| C6-MB-058 | ux-member | `/settings` hub | Open Appearance, Account, Security, Bookmarks and Recommendations | UI/client state; no direct API named | P0 |
| C6-MB-059 | ux-member | Home layout preference | Select Index/Curated as member and guest | UI/client state; no direct API named | P2 |
| C6-MB-060 | ux-member | Learning preferences fields | Change skill, topics, goals, formats and time | UI/client state; no direct API named | P0 |
| C6-MB-061 | ux-member | Save learning preferences | Save complete profile | /api/user/preferences | P2 |
| C6-MB-062 | ux-member | Reset learning preferences | Cancel/confirm reset and handle failure | /api/user/preferences | P2 |
| C6-MB-063 | ux-member | Learning states | Render loading, load error, no saved preferences and editor | UI/client state; no direct API named | P2 |
| C6-MB-064 | ux-member | Theme account writes | Change system and accent as member, force conflict/offline and retry | UI/client state; no direct API named | P2 |
| C6-MB-065 | ux-member | Font override | Choose every font and system default, reload and switch tabs | UI/client state; no direct API named | P0 |
| C6-MB-066 | ux-member | Onboarding step 1 | Choose Beginner, Intermediate or Advanced and Continue | UI/client state; no direct API named | P0 |
| C6-MB-067 | ux-member | Onboarding step 2 | Toggle topics, attempt zero and choose valid topics | UI/client state; no direct API named | P2 |
| C6-MB-068 | ux-member | Onboarding step 3 | Toggle goals, attempt zero and choose valid goals | UI/client state; no direct API named | P2 |
| C6-MB-069 | ux-member | Onboarding step 4 | Toggle formats, attempt zero and choose valid formats | UI/client state; no direct API named | P2 |
| C6-MB-070 | ux-member | Onboarding step 5 | Select time commitment and Save preferences | /api/user/preferences | P2 |
| C6-MB-071 | ux-member | Onboarding navigation/draft | Continue, Back, browser Back/Forward and reload mid-flow | UI/client state; no direct API named | P0 |
| C6-MB-072 | ux-member | Onboarding skip/completion | Save and browse later, revisit completed onboarding and complete again | UI/client state; no direct API named | P2 |
| C6-MB-073 | ux-member | Onboarding states | Trigger preference/category load failure and save failure | UI/client state; no direct API named | P2 |
| C6-MB-074 | ux-member | Public API key consumption | Use created key against public API and docs | /api/public/me | P0 |
| C6-MB-075 | ux-member | **C5-UNVERIFIED: Offline handling** | Take member queries and each mutation offline, then reconnect | UI/client state; no direct API named | P2 |
| C6-MB-076 | ux-member | **C5-UNVERIFIED: Reduced motion** | Use all member surfaces with reduced motion | UI/client state; no direct API named | P2 |
| C6-MB-077 | ux-member | **C5-UNVERIFIED: Touch was checked by emulation only** | Repeat member controls on real touch input | UI/client state; no direct API named | P2 |
| C6-MB-078 | ux-member | **C5-UNVERIFIED: Keyboard walk at 820/390** | Walk every settings and member page at touch widths | UI/client state; no direct API named | P0 |
| C6-MB-079 | ux-member | **C5-UNVERIFIED: Clerk member session out of reach** | Exercise actual non-owner Clerk member auth and return | UI/client state; no direct API named | P0 |
| C6-MB-080 | ux-member | **C5-UNVERIFIED: #82 tag-card actions not re-driven** | Re-drive every action on `/tag/hls` cards at touch widths | UI/client state; no direct API named | P0 |
| C6-MB-081 | ux-member | Member API aliases/compatibility | Exercise canonical and legacy contribution/bookmark/recommendation routes used by older surfaces | /api/submit, /api/user/submissions/:id, /api/user/submissions, /api/recommendations/feedback, /api/interactions | P0 |
