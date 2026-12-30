# Documentation Index

One home per topic. When a guide and the code disagree, the code wins: fix the guide.

**Working on this repo as an agent?** Start with [../CLAUDE.md](../CLAUDE.md)
(Claude Code) or [../AGENTS.md](../AGENTS.md) (Codex), then
[../RELEASE.md](../RELEASE.md) before publishing. [../replit.md](../replit.md) holds
workspace notes and deploy pitfalls.

## Getting started

| Document | What it covers |
|----------|----------------|
| [../README.md](../README.md) | Project overview and entry points |
| [SETUP.md](./SETUP.md) | Development environment setup (Replit + local) |
| [ENVIRONMENT.md](./ENVIRONMENT.md) | Supported environment variables by owner |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Contribution workflow and standards |
| [../DEVELOPMENT.md](../DEVELOPMENT.md) | Linting, formatting, type-checking |
| [../CHANGELOG.md](../CHANGELOG.md) | Dated project changes |

## Architecture & code

| Document | What it covers |
|----------|----------------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, stack, request flow |
| [CODE-MAP.md](./CODE-MAP.md) | Where to find functionality in the codebase |
| [DATABASE.md](./DATABASE.md) | Schema inventory + migration workflow |
| [DATABASE-BACKUP.md](./DATABASE-BACKUP.md) | Full backup and restore |
| [API.md](./API.md) | API conventions; live spec at `/api/docs` + `/api/openapi.json` |
| [api/openapi.yaml](./api/openapi.yaml) | Generated OpenAPI contract snapshot |
| [AUTH_SESSION_POLICY.md](./AUTH_SESSION_POLICY.md) | Clerk identity/session ownership |

## Frontend

| Document | What it covers |
|----------|----------------|
| [COMPONENT-LIBRARY.md](./COMPONENT-LIBRARY.md) | Component groups and shadcn/ui conventions |
| [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) | 2-system × 10-accent design system |
| [AGENTS.md](./AGENTS.md) | Rules new UI must follow to use the design system |
| [AUTH-APPEARANCE.md](./AUTH-APPEARANCE.md) | Clerk auth appearance token mapping |
| [UX-DECISIONS-2026-09-01.md](./UX-DECISIONS-2026-09-01.md) | Product decisions for the 2026-09-01 audit's content-strategy findings |
| [TANSTACK-QUERY.md](./TANSTACK-QUERY.md) | Data-fetching conventions (query client, apiRequest) |

## Features

| Document | What it covers |
|----------|----------------|
| [AI-SERVICES.md](./AI-SERVICES.md) | Claude enrichment, recommendations, research agent |
| [GITHUB-SYNC-DEEP-DIVE.md](./GITHUB-SYNC-DEEP-DIVE.md) | GitHub import/export flow |
| [CONTRIBUTION-REVIEWS.md](./CONTRIBUTION-REVIEWS.md) | Daily contribution review and its GitHub Actions trigger |
| [RESOURCE-KINDS.md](./RESOURCE-KINDS.md) | How a resource gets its kind |
| [CONTACT-VARIANTS.md](./CONTACT-VARIANTS.md) | Optional, default-off contact experiences |
| [ANALYTICS.md](./ANALYTICS.md) | Google Analytics (GA4) integration |
| [MIXPANEL.md](./MIXPANEL.md) | Mixpanel event and consent plan |
| [ADMIN-GUIDE.md](./ADMIN-GUIDE.md) | Admin panel guide (all dashboard tabs) |
| [../RESEARCH_FEATURE.md](../RESEARCH_FEATURE.md) | AI Researcher feature reference |
| [../seo_strategy.md](../seo_strategy.md) | SEO/GEO strategy and technical notes |
| [performance-budgets.md](./performance-budgets.md) | Client bundle and mobile performance budgets |

## Deployment

| Document | What it covers |
|----------|----------------|
| [../RELEASE.md](../RELEASE.md) | Release contract: what must be true before and after a publish |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Replit publish flow, Railway, Cloudflare, containers |
| [DOCKER.md](./DOCKER.md) | Docker build/run + verification (single Docker home) |
| [../SECURITY.md](../SECURITY.md) | Security policy and reporting |

## Plans, audits and dated records

These describe one moment or one run. They are evidence, not current guidance.

| Record | What it holds |
|----------|----------------|
| [PRODUCTION-COMPLETION.md](./PRODUCTION-COMPLETION.md) | Master plan and work log; replaces earlier plans |
| [AI-ROUTING-AUDIT.md](./AI-ROUTING-AUDIT.md) | AI provider routing audit, December 2026 |
| [CONTRIBUTION-AI-REVIEW.md](./CONTRIBUTION-AI-REVIEW.md) | Proposal for paid contribution advice; not authorized |
| [history/](./history/) | Older reports, audits and changelog |

Other dated files and the `audit*`, `parity*` and `verification` folders are records of
the same kind.

Screenshots used by the README live in [screenshots/](./screenshots/).
