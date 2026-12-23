import { RESOURCE_KIND_LABELS, type ResourceKind } from "@shared/resourceKinds-core";
import type { HomeStats } from "@/components/home/HomePresentation";

const count = (value: number): string => (Number.isFinite(value) ? value.toLocaleString() : "—");

/** The filtered-count line for a selected kind; "" when no kind is selected or no count is known. */
export function kindStatusText(stats: HomeStats, selectedKind?: ResourceKind | null): string {
  if (!selectedKind || stats.matching === undefined) return "";
  return `Showing ${count(stats.matching)} ${RESOURCE_KIND_LABELS[selectedKind]} of ${count(stats.scopeTotal ?? stats.total)}`;
}
