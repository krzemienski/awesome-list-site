export interface Contribution {
  number: number;
  title: string;
  author: string;
  head: string;
  branch: string;
  base: string;
  local: boolean;
  files: { name: string; status: string; changes: string; warning?: string }[];
  links: {
    url: string;
    kind: string;
    title?: string;
    description?: string;
    taxonomy?: string;
    matches: string[];
    related: number[];
  }[];
}

export interface Difference {
  kind: string;
  id?: number;
  title: string;
  url: string;
  site?: string;
  flagged?: boolean;
  path: string;
  readme: { line: number; text: string; path: string; title: string; url: string; description: string }[];
  notes: string[];
  pulls: number[];
  patch?: { line: number; replace: boolean; text: string; update?: number };
  verify?: boolean;
}

export interface Review {
  repository: string;
  branch: string;
  revision: string;
  token: string;
  contributions: Contribution[];
  differences: Difference[];
  warnings: string[];
}

export type Decision = 'approve' | 'reject' | 'defer';
export interface QueueItem {
  key: string;
  title: string;
  resourceId?: number;
  details: string;
  href: string;
  recommendation: string;
  evidence: string[];
  blocked: boolean;
  incomplete?: boolean;
  revision: string;
  previous?: string;
}
/**
 * Splits the queue by whether someone approved or rejected the item. A deferred item has a
 * previous action too, but still waits. The README comparison is not a contribution.
 */
export function splitByDecision<T extends Pick<QueueItem, 'key' | 'previous'>>(items: T[]) {
  const contributions = items.filter((item) => item.key !== 'readme');
  const undecided = contributions.filter((item) => !/^(approve|reject):/.test(item.previous ?? ''));
  return { undecided, decided: contributions.length - undecided.length, readme: contributions.length < items.length };
}
export interface ReviewRun {
  slot?: string;
  day: string;
  manual?: boolean;
  state: 'running' | 'failed' | 'complete' | 'paused' | 'incomplete';
  retryAt?: string;
  at: string;
  summary: string;
  /** Contributions with no approve or reject decision. Absent on runs recorded before it was counted. */
  undecided?: number;
  items?: Pick<QueueItem, 'key' | 'href' | 'recommendation' | 'evidence'>[];
}
export interface ReviewStatus {
  day: string;
  next: string;
  overdue: boolean;
  runs: ReviewRun[];
  decisions: {key: string; action: Decision; resourceId?: number; reason: string; actor: string; at: string}[];
}
