import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebounce } from "@/hooks/useDebounce";
import { describeLoadError } from "@/lib/apiError";
import { apiRequest } from "@/lib/queryClient";

const SHOWN = 8;

export interface PickedResource { id: number; title: string }

/** Search the published catalog and collect the resources one run should cover. */
export function ResourcePicker({ picked, onChange }: { picked: PickedResource[]; onChange: (next: PickedResource[]) => void }) {
  const [text, setText] = useState("");
  const search = useDebounce(text.trim(), 300);
  const query = useQuery<{ results: { id: number; title: string; url: string }[] }>({
    queryKey: ["/api/search", "enrichment-picker", search],
    queryFn: () => apiRequest(`/api/search?q=${encodeURIComponent(search)}&limit=50`),
    enabled: search.length > 1,
  });
  const found = (query.data?.results ?? []).filter(row => !picked.some(item => item.id === row.id)).slice(0, SHOWN);

  return (
    <div className="space-y-3 pl-9">
      <Label htmlFor="enrich-search">Find resources</Label>
      <Input id="enrich-search" type="search" value={text} onChange={event => setText(event.target.value)}
        placeholder="Search by title or topic" data-testid="input-enrich-search" />
      {query.isError && <p role="alert" className="text-xs text-destructive">{describeLoadError(query.error)}</p>}
      {query.isPaused && <p role="status" className="text-xs text-muted-foreground">You&apos;re offline. The search will run when your connection returns.</p>}
      {search.length > 1 && query.isSuccess && found.length === 0 && <p className="text-xs text-muted-foreground">{picked.length > 0 ? "No other resources match." : "No resources match."}</p>}
      {found.length > 0 && (
        <ul className="space-y-1" aria-label="Search results">
          {found.map(row => (
            <li key={row.id}>
              <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start whitespace-normal px-2 text-left"
                onClick={() => onChange([...picked, { id: row.id, title: row.title }])}>
                <Plus className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0"><span className="block text-sm">{row.title}</span>
                  <span className="block break-all text-xs font-normal text-muted-foreground">{row.url}</span></span>
                <span className="sr-only"> (add)</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Chosen resources" data-testid="list-picked-resources">
          {picked.map(item => (
            <li key={item.id}>
              <Button type="button" size="sm" variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal text-left"
                aria-label={`Remove ${item.title}`} onClick={() => onChange(picked.filter(other => other.id !== item.id))}>
                {item.title}<X className="ml-2 h-3 w-3 shrink-0" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
