import type { ResourceKind } from "@shared/resourceKinds-core";
import type { HomeStats } from "@/components/home/HomePresentation";

export const KIND_LABELS: Record<string, string> = {
  tools: "Tools & SDKs",
  libraries: "Libraries",
  standards: "Standards",
  events: "Events",
  protocols: "Protocols",
};

const count = (value: number): string => (Number.isFinite(value) ? value.toLocaleString() : "—");

/** The filtered-count line for a selected kind; "" when no kind is selected or no count is known. */
export function kindStatusText(stats: HomeStats, selectedKind?: ResourceKind | null): string {
  if (!selectedKind || stats.matching === undefined) return "";
  return `Showing ${count(stats.matching)} ${KIND_LABELS[selectedKind]} of ${count(stats.scopeTotal ?? stats.total)}`;
}
