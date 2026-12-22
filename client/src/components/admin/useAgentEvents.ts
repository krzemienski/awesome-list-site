import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { AgentEvent } from "@shared/schema";

const PAGE = 200;
/** Parallel agents can store events slightly out of order, so each poll re-reads the last few. */
const OVERLAP = 40;
const KEEP = 1000;

function merge(old: AgentEvent[], more: AgentEvent[]): AgentEvent[] {
  const bySeq = new Map([...old, ...more].map(event => [event.seq, event]));
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

/**
 * The event stream of one agent run. Research runs are short and load whole.
 * An enrichment run can store ten thousand events, so it loads the newest page,
 * then only what is new, and earlier pages on request.
 */
export function useAgentEvents(jobType: "research" | "enrichment", jobId: number, isActive?: boolean) {
  const queryClient = useQueryClient();
  const paged = jobType === "enrichment";
  const url = `${paged ? "/api/enrichment" : "/api/researcher"}/jobs/${jobId}/events`;
  const queryKey = [url];

  const query = useQuery<AgentEvent[]>({
    queryKey,
    enabled: !!jobId,
    refetchInterval: isActive ? 2000 : false,
    ...(paged ? {
      queryFn: async () => {
        const old = queryClient.getQueryData<AgentEvent[]>(queryKey) ?? [];
        const last = old.at(-1)?.seq;
        const more = await apiRequest(last === undefined ? `${url}?limit=${PAGE}` : `${url}?limit=500&afterSeq=${Math.max(0, last - OVERLAP)}`) as AgentEvent[];
        // Earlier pages can arrive while this request is running.
        const current = queryClient.getQueryData<AgentEvent[]>(queryKey) ?? [];
        return merge(current, more).slice(-Math.max(KEEP, current.length));
      },
    } : {}),
  });

  const first = query.data?.[0]?.seq ?? 0;
  const earlier = useMutation({
    mutationFn: () => apiRequest(`${url}?limit=${PAGE}&beforeSeq=${first}`) as Promise<AgentEvent[]>,
    onSuccess: more => queryClient.setQueryData<AgentEvent[]>(queryKey, old => merge(more, old ?? [])),
  });
  return { ...query, earlier, hasEarlier: paged && first > 0 };
}
