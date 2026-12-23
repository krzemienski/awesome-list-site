/**
 * Plain-language name and outcome for every audit action. The outcome is
 * explicit so a rejection never reads as a failed request and an action
 * missing here is shown as "recorded", never as a success.
 */
export interface AuditActionInfo {
  label: string;
  outcome: "completed" | "approved" | "rejected" | "pending" | "failed" | "degraded";
}

const done = (label: string): AuditActionInfo => ({ label, outcome: "completed" });

/** Written when the server refuses or fails an admin change. */
export const ADMIN_CHANGE_FAILED = "admin.change_failed";

const ACTIONS: Record<string, AuditActionInfo> = {
  [ADMIN_CHANGE_FAILED]: { label: "Change not made", outcome: "failed" },
  create: done("Created resource"),
  created: done("Created resource"),
  update: done("Updated resource"),
  updated: done("Updated resource"),
  approved: { label: "Published resource", outcome: "approved" },
  rejected: { label: "Rejected resource", outcome: "rejected" },
  pending: { label: "Moved resource to review", outcome: "pending" },
  archived: done("Archived resource"),
  deleted: done("Deleted resource"),
  withdrawn: done("Withdrew submission"),
  status_changed: done("Changed resource status"),
  synced: done("Synced resource"),
  imported: done("Imported resource"),
  import: done("Imported resources"),
  bulk_import: done("Imported resources"),
  exported: done("Exported catalog to GitHub"),
  export: done("Exported catalog"),
  skip: done("Skipped resource"),
  ai_enriched: done("Enriched resource"),
  ai_enriched_degraded: { label: "Enriched resource in part", outcome: "degraded" },
  ai_enrichment_failed: { label: "Enrichment failed", outcome: "failed" },
  "enrichment.started": done("Started enrichment"),
  "enrichment.resumed": done("Resumed enrichment"),
  "enrichment.cancelled": done("Cancelled enrichment"),
  research_started: done("Started research"),
  research_finished: done("Research ended"),
  "research.cancelled": done("Cancelled research"),
  "discovery.approved": { label: "Approved research find", outcome: "approved" },
  "discovery.approved_all": { label: "Approved all research finds", outcome: "approved" },
  "discovery.rejected": { label: "Rejected research find", outcome: "rejected" },
  edit_suggested: { label: "Suggested edit", outcome: "pending" },
  edit_approved: { label: "Approved edit", outcome: "approved" },
  edit_rejected: { label: "Rejected edit", outcome: "rejected" },
  edit_superseded: done("Edit replaced by a newer one"),
  edit_withdrawn: done("Withdrew edit"),
  category_created: done("Created category"),
  category_updated: done("Updated category"),
  category_deleted: done("Deleted category"),
  subcategory_created: done("Created subcategory"),
  subcategory_updated: done("Updated subcategory"),
  subcategory_deleted: done("Deleted subcategory"),
  sub_subcategory_created: done("Created third-level category"),
  sub_subcategory_updated: done("Updated third-level category"),
  sub_subcategory_deleted: done("Deleted third-level category"),
  "link_check.started": done("Started link check"),
  "link_check.cancelled": done("Cancelled link check"),
  "link_report.resolved": done("Resolved broken-link report"),
  "link_report.dismissed": done("Dismissed broken-link report"),
  "github.configured": done("Changed GitHub repository"),
  "github.import_started": done("Started GitHub import"),
  "github.imported": done("Imported from GitHub"),
  "github.queue_processed": done("Ran GitHub queue"),
  "database.seeded": done("Seeded catalog"),
  "users.exported": done("Exported users"),
  "catalog.exported": done("Downloaded catalog"),
  "catalog.exported_github": { label: "Started GitHub export", outcome: "pending" },
  "database.exported": done("Downloaded catalog snapshot"),
  "resources.exported": done("Downloaded resources"),
  "categories.exported": done("Downloaded categories"),
  "database.backed_up": done("Backed up database"),
  maintenance_backfill_approved_at: done("Filled missing approval dates"),
  maintenance_canonicalize_tags: done("Cleaned up tags"),
  qa_cleanup: done("Deleted test rows"),
  contact_submission_deleted: done("Deleted contact message"),
  "user.name_changed": done("Changed user name"),
  "user.role_changed": done("Changed user role"),
  "user.deleted": done("Deleted user"),
  "user.sign_in_linked": done("Linked sign-in to user"),
  "journey.updated": done("Updated journey"),
  "journey.step_created": done("Added journey step"),
  "journey.step_updated": done("Updated journey step"),
  "journey.step_group_updated": done("Updated journey step"),
  "journey.step_deleted": done("Deleted journey step"),
  "journey.step_group_deleted": done("Deleted journey step"),
  "journey.steps_reordered": done("Reordered journey steps"),
  recommendation_clicked: done("Opened recommendation"),
  recommendation_dismissed: done("Dismissed recommendation"),
  recommendation_feedback_helpful: done("Marked recommendation helpful"),
  recommendation_feedback_not_for_me: done("Marked recommendation not for me"),
  recommendation_feedback_already_known: done("Marked recommendation already known"),
  recommendation_feedback_hidden: done("Hid recommendation"),
  recommendation_feedback_restored: done("Restored recommendation"),
  "auth.login": done("Signed in"),
  "auth.register": done("Created account"),
  // Legacy rows from the retired local sign-in.
  "auth.logout": done("Signed out"),
  "auth.login_failed": { label: "Sign-in failed", outcome: "failed" },
};

export function auditActionInfo(action: string): { label: string; outcome: AuditActionInfo["outcome"] | "recorded" } {
  const known = ACTIONS[action];
  if (known) return known;
  const words = action.replace(/[._-]+/g, " ").trim();
  return { label: words.charAt(0).toUpperCase() + words.slice(1), outcome: "recorded" };
}

/** Actions whose plain-language name contains the text, so a search finds what the screen shows. */
export function auditActionsMatching(text: string): string[] {
  const needle = text.trim().toLowerCase();
  return Object.keys(ACTIONS).filter((action) => ACTIONS[action].label.toLowerCase().includes(needle));
}
