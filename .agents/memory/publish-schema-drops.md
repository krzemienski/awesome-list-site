---
name: Publish can drop tables missing from development
description: Why a journaled migration can disappear from production
---
Apply migrations to development before every Publish and compare both schemas.
**Why:** Publish makes production match development. A table created only by production's boot migrator disappeared after a later publish, and the journal stopped the migrator from recreating it.
**How to apply:** For “relation does not exist” errors, check the table and migration journal in both databases before suspecting code or credentials.
