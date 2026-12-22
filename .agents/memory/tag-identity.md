---
name: Tag identity
description: How to add tag aliases or keep-words without redirecting a real tag to the wrong page
---
Fix split tags by adding to the shared alias and keep lists, not by rewriting stored tags. The SQL form of the rule is built from the same lists.

**Why:** a blanket "restore the lost s" alias once sent VCM (a real codec standard) to VCMS. NAT, WMA, VCA, ACE and FOM have the same problem.

**How to apply:** test new entries against the production tag list, not development, which has far fewer tags. Look for keys that are real terms, aliases that point at another alias, and tags equal once hyphens and dots are removed. Bulk enrichment brings new split spellings, so recheck after a large run.
