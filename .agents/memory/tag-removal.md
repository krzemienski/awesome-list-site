---
name: Tag removal in the admin editor
description: Why a removed tag comes back after enrichment, and the order that keeps it out
---
Rule: remove a wrong tag after the resource's last enrichment run, not before.
**Why:** the admin edit changes the tags on the resource, but not the separate tag table. Enrichment reads both and restores the removed tag.
**How to apply:** correct title or description first, enrich, then fix tags. A tag edit alone does not make a result stale. Drop this note once the editor writes both places.
