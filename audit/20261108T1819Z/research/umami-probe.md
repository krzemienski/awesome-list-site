# Umami opt-out flag probe (R-CONSENT-REPLIT)

Signed out, read-only, chrome-devtools MCP, 2026-11-08. Target: https://awesome.video, tracker https://i.replit.com/script.js.

## 1. Control (isolatedContext umami-a, no flag)

| Page | POST to i.replit.com/api/send |
|---|---|
| `/` (waited 3 s) | 3 (reqid 32, 50, 51; plus 1 OPTIONS preflight) |
| `/categories` (full navigation, waited 3 s) | 3 (reqid 71, 95, 96) |

Cross-check via `performance.getEntriesByType('resource')`: 3 `api/send` fetch entries on `/categories`.

## 2. Flag set (isolatedContext umami-b)

Loaded `/`, ran `localStorage.setItem('umami.disabled','1')` (read back `"1"`), reloaded, waited 3 s.

| Page (loaded after flag set) | POST to i.replit.com/api/send |
|---|---|
| `/` after reload | 0 |
| `/categories` (full navigation) | 0 |

Network list on both pages shows `GET https://i.replit.com/script.js [200]` only; no `/api/send`, no OPTIONS. The flag stayed `"1"` throughout.

## 3. Code check

Source saved at `e2e-evidence/20261108T1819Z/umami/script.js` (4655 bytes). The gate function `U`:

```
U=()=>et||!S||y?.getItem("umami.disabled")||O&&!P.includes(h)||$&&(()=>{const t=l||r||i;return 1===t||"1"===t||"yes"===t})()
```

`y` is `window.localStorage` (set at the top of the script, guarded by try/catch). Any truthy `umami.disabled` value makes `U()` true, which suppresses sends. The same script also checks `et` (server-side `disabled` response) and the `data-do-not-track` attribute.

## 4. Banner code (client/src, not edited)

- `decide(value)` handler: `client/src/components/ui/consent-banner.tsx:192` (calls `setAnalyticsConsent(value)` at :193; on "granted" runs initGA/Mixpanel/Posthog/Amplitude from :195).
- Decline: `consent-banner.tsx:295` (compact banner, `decide("denied")`) and `:351` (full banner, `decide("denied")`).
- Allow: `consent-banner.tsx:303` and `:362` (`decide("granted")`).
- Settings dialog path: `:250` (`decide(draft)`).
- Replit tracker gating today: `client/src/lib/replit-analytics.ts:51` (`isDeclined`), `:96` (flush skips when declined), `:101-103` (queue cleared on `analytics-consent-changed`). This only gates the app's own custom events via `window.umami.track`. The platform-injected script's automatic pageview beacons are not gated, which is the defect.
- CSP allows the script: `server/index.ts:89`.

## Caveat

The flag was set before reload, so the tracker read it at load. Not probed: setting it mid-session without reload (the script reads `localStorage` on every send via `U()`, so it should also stop beacons, but this was not exercised).

## Verdict

HONOURS
