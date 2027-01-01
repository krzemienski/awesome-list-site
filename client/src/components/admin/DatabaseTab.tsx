import { useRef, useState, type MouseEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  TerminalSquare,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { describeWriteError } from "@/lib/apiError";
import { formatRelativeAgo } from "@/lib/utils";
import type { AdminDatabaseOverview } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { RESEED_CONFIRMATION } from "@shared/reseed-confirmation";
import { AdminOpsTable as Table, Stat, StatusChip, TableShell } from "@/components/admin/AdminOpsPrimitives";
import "./admin-ops-export-database.css";
import "./admin-ops-database-phone.css";

/**
 * @description Props for the DatabaseTab component
 */
interface DatabaseTabProps {
  stats?: {
    users: number;
    resources: number;
    journeys: number;
    pendingApprovals: number;
    // Run3 audit R3-22: status-split counts from /api/admin/stats so this
    // panel can show the live (public) number instead of the raw row count.
    totalPublic?: number;
    totalPending?: number;
    /** Rows with status='rejected' (Audit2 BUG-050: was misnamed totalDeleted). */
    totalRejected?: number;
    /** Real pg_catalog storage metrics (absent until /api/admin/stats answers). */
    database?: AdminDatabaseOverview;
  };
}

/** "24 KB" / "12.4 MB" / "34 MB" / "1.2 GB" — the same rounding the parity reference applies. */
const formatStorageSize = (bytes: number): string => {
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
};

const keyTablesSummary = (keyCount: number, totalTables: number): string => {
  const total = totalTables.toLocaleString();
  if (keyCount === 0) return `None of the key tables exist in the primary PostgreSQL database (${total} tables in total)`;
  return `${keyCount} key table${keyCount === 1 ? "" : "s"} of ${total} in the primary PostgreSQL database`;
};

/**
 * @description Response type from the seed database API endpoint
 */
interface SeedDatabaseResponse {
  success: boolean;
  counts: {
    categoriesInserted: number;
    subcategoriesInserted: number;
    subSubcategoriesInserted: number;
    resourcesInserted: number;
    /** Clear & Re-seed only: resources kept because edits, discoveries or user data reference them. */
    resourcesPreserved?: number;
  };
  totalErrors: number;
  errors: string[];
}

/**
 * @description Manages database seeding operations for the admin dashboard.
 * Provides functionality to seed and clear/reseed the database with video resources.
 * Extracted from the main Admin Dashboard component for better code organization.
 */
export default function DatabaseTab({ stats }: DatabaseTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  // R2-H04: destructive Clear & Re-seed requires an explicit typed
  // confirmation inside a proper AlertDialog instead of a native confirm().
  const [reseedDialogOpen, setReseedDialogOpen] = useState(false);
  const [reseedConfirmText, setReseedConfirmText] = useState("");
  const reseedConfirmed = reseedConfirmText.trim() === "RESEED";
  // Run16 BUG-010: plain Seed Database is also a DB mutation — it must ask
  // before firing (consistent with Clear & Re-seed, which types RESEED).
  // A simple confirm dialog suffices since seeding is additive, not destructive.
  const [seedDialogOpen, setSeedDialogOpen] = useState(false);
  // Both dialogs are controlled and have no AlertDialogTrigger, so Radix has
  // nothing to return focus to. Remember the button that opened each one and
  // restore it on close; otherwise focus is lost and lands on the neighbouring
  // "Export" tab trigger, whose automatic activation switches tabs.
  const seedOpenerRef = useRef<HTMLElement | null>(null);
  const reseedOpenerRef = useRef<HTMLElement | null>(null);
  const restoreOpenerFocus = (openerRef: { current: HTMLElement | null }) => (event: Event) => {
    const opener = openerRef.current;
    openerRef.current = null;
    if (!opener?.isConnected) return;
    event.preventDefault();
    opener.focus({ preventScroll: true });
  };
  // F01/F02: the outcome of the last run stays on screen (toasts vanish) and
  // never claims success when items failed or the run was rolled back.
  const [seedResult, setSeedResult] = useState<(SeedDatabaseResponse & { mode: "seed" | "reseed" }) | null>(null);
  const [seedFailure, setSeedFailure] = useState<{ mode: "seed" | "reseed"; message: string } | null>(null);

  const seedDatabaseMutation = useMutation({
    mutationFn: async (options: { clearExisting?: boolean; confirm?: string } = {}) => {
      return (await apiRequest("/api/admin/seed-database", {
        method: "POST",
        body: JSON.stringify(options),
      })) as SeedDatabaseResponse;
    },
    onMutate: () => {
      setSeedResult(null);
      setSeedFailure(null);
    },
    onSuccess: (data: SeedDatabaseResponse, options) => {
      const reseed = Boolean(options.clearExisting);
      setSeedResult({ ...data, mode: reseed ? "reseed" : "seed" });
      void queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: data.totalErrors > 0
          ? reseed ? "Clear & Re-seed Partially Failed" : "Database Seeding Partially Failed"
          : reseed ? "Clear & Re-seed Completed" : "Database Seeded Successfully",
        variant: data.totalErrors > 0 ? "destructive" : "default",
        description: `Added ${data.counts.resourcesInserted} resources, ${data.counts.categoriesInserted} categories, ${data.counts.subcategoriesInserted} subcategories, and ${data.counts.subSubcategoriesInserted} sub-subcategories.`,
      });
    },
    onError: (error: unknown, options) => {
      // A reseed's data swap is transactional, but the route can still fail
      // after it commits, so neither mode can promise the catalog is
      // unchanged; a plain seed inserts as it goes.
      const message = describeWriteError(error, {
        fallback: "Failed to seed database. Please try again.",
        outcome: options.clearExisting
          ? "The catalog may not have changed. Check the catalog counts before trying again."
          : "Some items may already have been added. Check the catalog counts, then try again.",
      });
      setSeedFailure({
        mode: options.clearExisting ? "reseed" : "seed",
        message,
      });
      toast({
        title: options.clearExisting ? "Clear & Re-seed Failed" : "Database Seeding Failed",
        description: message,
        variant: "destructive",
      });
    },
  });

  const handleClearAndReseed = (event: MouseEvent<HTMLElement>) => {
    reseedOpenerRef.current = event.currentTarget;
    setReseedConfirmText("");
    setReseedDialogOpen(true);
  };

  const confirmClearAndReseed = () => {
    if (!reseedConfirmed) return;
    setReseedDialogOpen(false);
    seedDatabaseMutation.mutate({ clearExisting: true, confirm: RESEED_CONFIRMATION });
  };

  const database = stats?.database;
  const tableRows = database?.tableStats ?? [];
  const pendingMigrations = database && database.migrations.journaled !== null
    ? Math.max(0, database.migrations.journaled - database.migrations.applied)
    : null;

  return (
    <div className="admin-ops-database">
      <div className="admin-ops-stat-strip">
        {/* Live counts of the app tables (public schema). A backup also copies
            the migration journal (drizzle schema) and is a snapshot from when it
            ran, so its manifest counts one more table and differs in rows (PB01). */}
        <Stat
          label="Tables"
          value={database ? database.tables.toLocaleString() : "—"}
          description="app tables (public schema)"
        />
        <Stat
          label="Rows"
          value={
            <span data-testid="stat-db-live-resources">
              {database ? database.totalRows.toLocaleString() : "—"}
            </span>
          }
          description="live, app tables; a backup adds the migration journal as of its run"
        />
        <Stat
          label="Disk"
          value={database ? formatStorageSize(database.diskBytes) : "—"}
        />
        <Stat
          label="Migrations"
          value={database ? database.migrations.applied.toLocaleString() : "—"}
          description={
            pendingMigrations === null
              ? database
                ? "journal not shipped"
                : "Waiting for admin stats"
              : `${pendingMigrations} pending`
          }
        />
      </div>

      <details className="admin-ops-more">
        <summary className="btn ghost">Database seeding</summary>
      <section className="card admin-ops-database__seed">
        <header className="admin-ops-database__seed-header">
          <Database className="h-5 w-5 text-[var(--text-2)]" aria-hidden="true" />
          <div>
            <h2>Database Management</h2>
            <p>Seed the database with video resources from the awesome-video JSON source</p>
          </div>
        </header>
        <div className="admin-ops-database__seed-body">
          <Alert live="off" className="admin-ops-database__seed-alert">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Database Seeding</AlertTitle>
            <AlertDescription>
              This operation will populate the PostgreSQL database with all categories, subcategories,
              sub-subcategories, and resources from the awesome-video JSON source. Resources already
              in the database will be skipped.
            </AlertDescription>
          </Alert>

          <div className="admin-ops-database__seed-actions">
            <div className="admin-ops-database__seed-action">
              <Button
                onClick={(event) => {
                  seedOpenerRef.current = event.currentTarget;
                  setSeedDialogOpen(true);
                }}
                disabled={seedDatabaseMutation.isPending}
                data-testid="button-seed-database"
              >
                {seedDatabaseMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Seeding Database...
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4" />
                    Seed Database
                  </>
                )}
              </Button>
              <p>Add new resources without removing existing data</p>
            </div>

            <div className="admin-ops-database__seed-action">
              <Button
                onClick={handleClearAndReseed}
                disabled={seedDatabaseMutation.isPending}
                variant="destructive"
                data-testid="button-clear-reseed"
              >
                {seedDatabaseMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Clearing &amp; Reseeding...
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4" />
                    Clear &amp; Re-seed
                  </>
                )}
              </Button>
              <p>Replace the catalog from the source; rolls back entirely on any failure</p>
            </div>
          </div>

          {seedFailure && (
            <Alert
              variant="destructive"
              className="admin-ops-database__seed-result admin-ops-database__seed-result--bad"
              data-testid="seed-result-failed"
            >
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="flex flex-wrap items-center gap-2">
                {seedFailure.mode === "reseed" ? "Clear & Re-seed failed" : "Seeding failed"}
                <StatusChip status="Failed" />
              </AlertTitle>
              <AlertDescription>
                <p>{seedFailure.message}</p>
              </AlertDescription>
            </Alert>
          )}

          {seedResult && (
            <Alert
              variant={seedResult.totalErrors > 0 ? "destructive" : "default"}
              live={seedResult.totalErrors > 0 ? "assertive" : "polite"}
              className={`admin-ops-database__seed-result${seedResult.totalErrors > 0 ? " admin-ops-database__seed-result--warn" : ""}`}
              data-testid={seedResult.totalErrors > 0 ? "seed-result-partial" : "seed-result-success"}
            >
              {seedResult.totalErrors > 0 ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                /* DS-OK: global semantic status color for a completed seed result. */
                <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" />
              )}
              <AlertTitle className="flex flex-wrap items-center gap-2">
                {seedResult.totalErrors > 0
                  ? `${seedResult.mode === "reseed" ? "Clear & Re-seed" : "Seeding"} partially failed — ${seedResult.totalErrors} item${seedResult.totalErrors === 1 ? "" : "s"} not imported`
                  : seedResult.mode === "reseed" ? "Clear & Re-seed completed" : "Seeding completed"}
                <StatusChip status={seedResult.totalErrors > 0 ? "Warning" : "Completed"} />
              </AlertTitle>
              <AlertDescription>
                <dl>
                  <dt>Categories inserted:</dt>
                  <dd>{seedResult.counts.categoriesInserted}</dd>
                  <dt>Subcategories inserted:</dt>
                  <dd>{seedResult.counts.subcategoriesInserted}</dd>
                  <dt>Sub-subcategories inserted:</dt>
                  <dd>{seedResult.counts.subSubcategoriesInserted}</dd>
                  <dt>Resources inserted:</dt>
                  <dd data-testid="seed-result-resources-inserted">{seedResult.counts.resourcesInserted}</dd>
                  {seedResult.mode === "reseed" && typeof seedResult.counts.resourcesPreserved === "number" ? (
                    <>
                      <dt>Resources preserved (referenced by edits, discoveries or user data):</dt>
                      <dd data-testid="seed-result-resources-preserved">{seedResult.counts.resourcesPreserved}</dd>
                    </>
                  ) : null}
                  <dt>Errors:</dt>
                  <dd className="admin-ops-database__seed-errors" data-testid="seed-result-error-count">{seedResult.totalErrors}</dd>
                </dl>
                {seedResult.errors.length > 0 ? (
                  <ul className="admin-ops-database__seed-error-list" data-testid="seed-result-errors">
                    {seedResult.errors.map((error, index) => <li key={index}>{error}</li>)}
                  </ul>
                ) : null}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </section>
      </details>

      <TableShell
        title="Key tables"
        sub={
          <span data-testid="text-database-key-tables">
            {database ? keyTablesSummary(tableRows.length, database.tables) : "PostgreSQL — primary database"}
          </span>
        }
      >
        {database && tableRows.length === 0 ? (
          <p className="admin-ops-table__empty" data-testid="text-database-key-tables-empty">
            No key tables to list.
          </p>
        ) : (
        <Table className="table admin-ops-table" data-testid="table-database-tables" scrollLabel="Key tables, scrollable">
          <thead>
            <tr>
              <th>Name</th>
              <th title="Every row in the table, whatever its status. The catalog size on Overview counts approved resources only.">Rows (all statuses)</th>
              <th>Size</th>
              {/* max(updated_at|created_at) over the rows that still exist:
                  deletes leave no timestamp, so this is not a last-write time. */}
              <th title="Latest created or updated timestamp among the table's current rows. Deletes are not tracked.">Newest row</th>
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row) => (
              <tr key={row.name}>
                <td className="admin-ops-table__name">{row.name}</td>
                <td className="admin-ops-table__mono">{row.rows.toLocaleString()}</td>
                <td className="admin-ops-table__mono">{formatStorageSize(row.bytes)}</td>
                <td className="admin-ops-table__mono admin-ops-table__muted">{formatRelativeAgo(row.lastWriteAt)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        )}
      </TableShell>

      <AlertDialog open={seedDialogOpen} onOpenChange={setSeedDialogOpen}>
        <AlertDialogContent
          data-testid="dialog-seed-database"
          onCloseAutoFocus={restoreOpenerFocus(seedOpenerRef)}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              Seed the database?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This adds all categories, subcategories, and resources from the
              awesome-video JSON source. Resources already in the database are
              skipped, so no existing data is removed — but new rows may be added.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-seed-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setSeedDialogOpen(false);
                seedDatabaseMutation.mutate({ clearExisting: false });
              }}
              data-testid="button-seed-confirm"
            >
              Seed Database
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={reseedDialogOpen} onOpenChange={setReseedDialogOpen}>
        <AlertDialogContent
          data-testid="dialog-clear-reseed"
          onCloseAutoFocus={restoreOpenerFocus(reseedOpenerRef)}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Clear all data and re-seed?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This replaces <strong>all categories and every resource that nothing else
              references</strong> with the awesome-video source. Resources referenced by edits,
              research discoveries, journeys, bookmarks, favorites or other user data are kept
              with their ids. The source is downloaded and validated first, and the whole
              replacement runs in one transaction: if anything fails, nothing changes.
              A successful run cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reseed-confirm">
              Type <span className="font-mono font-bold">RESEED</span> to confirm
            </Label>
            <Input
              id="reseed-confirm"
              value={reseedConfirmText}
              onChange={(e) => setReseedConfirmText(e.target.value)}
              placeholder="RESEED"
              autoComplete="off"
              data-testid="input-reseed-confirm"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-reseed-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmClearAndReseed}
              disabled={!reseedConfirmed}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-reseed-confirm"
            >
              Clear &amp; Re-seed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}