-- Allow the "guides" kind. Widens the existing check; no column or row changes.
ALTER TABLE "resources" DROP CONSTRAINT IF EXISTS "resources_kind_check";
--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_kind_check"
  CHECK ("kind" IS NULL OR "kind" IN (
    'tools','libraries','standards','events','protocols','guides','other'
  ));
