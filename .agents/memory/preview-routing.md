---
name: Preview routing
description: Distinguish design-system responses from the catalog server in development.
---
Check which server answered before diagnosing missing SEO tags.
**Why:** The preview domain can serve the standalone design-system HTML even for sitemap requests while Express is listening.
**How to apply:** For HTTP metadata checks, target the running application port directly with the development hostname preserved.
