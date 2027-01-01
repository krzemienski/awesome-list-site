# Tools inventory (2026-11-08T18:22:20Z)
- Browser: chrome-devtools MCP (mcp__chrome-devtools__*), agent-browser skill, browser-use plugin. Lanes use chrome-devtools with isolated pages (new_page isolatedContext) or agent-browser --session per lane.
- PostHog: plugin posthog@posthog installed; MCP plugin:posthog:posthog needs OAuth (authorize URL handed to owner 2026-11-08T18:22:20Z). Skills available: posthog:querying-posthog-data, posthog:triaging-error-issues, posthog:investigating-error-issue, posthog:finding-sessions-to-watch, posthog:building-a-dashboard, posthog:analyzing-funnel-correlation. Not used: feature-flag/experiment skills. POSTHOG_LLMA_CC_ENABLED not set.
- Replit MCP (publish_app, get_publish_status) + replit-deploy skill (repo .claude/skills/replit-deploy) + SSH alias awesome-replit.
- gh CLI (krzemienski/awesome-list-site). context7 for library docs.
- Audit accounts: ~/.cache/awesome-audit/audit-admin.env (AUDIT_ADMIN_EMAIL/PASSWORD), member.env (MEMBER_EMAIL/PASSWORD); values never printed. Owner .env unreadable by agents (ProofPunk T3 hook).
- Discord MCP failed to connect (unused).
