-- Anonymous consent-banner outcome counts per hour. Counts only: no IP, path,
-- user agent or identifier. Idempotent: publish pre-applies the schema diff and
-- the boot migrator re-runs this file.
CREATE TABLE IF NOT EXISTS "consent_hourly" (
	"hour" timestamp with time zone NOT NULL,
	"template" text NOT NULL,
	"outcome" text NOT NULL,
	"viewport_class" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "consent_hourly_hour_template_outcome_viewport_class_pk" PRIMARY KEY("hour","template","outcome","viewport_class")
);
