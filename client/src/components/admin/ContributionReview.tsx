import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Contribution, Difference, Review } from '@shared/contribution-review';
import { apiRequest } from '@/lib/queryClient';
import { describeLoadError, describeWriteError } from '@/lib/apiError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const endpoint = '/api/github/contributions';
const pageSize = 20;
interface Result {
  message: string;
  url?: string;
}
interface Stage {
  url: string;
  title: string;
  pull?: number;
  path: string;
}

function PullDetail({ pull, repo, stage }: { pull: Contribution; repo: string; stage?: (s: Stage) => void }) {
  return (
    <details className="border-b py-3">
      <summary className="cursor-pointer font-medium">
        #{pull.number} {pull.title} · @{pull.author} · {pull.files.length} {pull.files.length === 1 ? "file" : "files"}
      </summary>
      <div className="space-y-2 pt-2">
        <a className="underline" href={`${repo}/pull/${pull.number}/files`} target="_blank" rel="noreferrer">
          Review on GitHub
        </a>{' '}
        · {pull.head.slice(0, 8)} → {pull.base} · Unmerged
        {!pull.links.length && <p>Manual review: no resource URL identified.</p>}
        {pull.links.map((link) => (
          <div className="rounded border p-2" key={link.url}>
            <strong>{link.kind}</strong> · {link.url}
            {link.kind !== 'Removal' && (
              <p>
                {link.title ?? 'Check title'} · {link.taxonomy ?? 'Check taxonomy in patch'} ·{' '}
                {link.description ?? 'Check description'}
              </p>
            )}
            {link.related.length > 0 && (
              <p>Duplicate or conflicting proposal: {link.related.map((n) => `#${n}`).join(', ')}</p>
            )}
            {link.matches.length ? (
              link.matches.map((m) => <p key={m}>{m}</p>)
            ) : (
              <p>No matching catalog or README URL</p>
            )}
            {stage &&
              link.title &&
              link.description &&
              !link.matches.length &&
              !link.related.length &&
              pull.links.every((l) => l.kind === 'Addition') && (
                <Button
                  variant="outline"
                  onClick={() => stage({ title: link.title!, url: link.url, pull: pull.number, path: '' })}
                >
                  Stage for moderation
                </Button>
              )}
          </div>
        ))}
        {pull.files.map((file) => (
          <details key={file.name}>
            <summary className="cursor-pointer">
              {file.name} · {file.status} {file.warning}
            </summary>
            <pre className="whitespace-pre-wrap bg-muted p-2 text-xs">{file.changes}</pre>
          </details>
        ))}
      </div>
    </details>
  );
}

export default function ContributionReview() {
  const client = useQueryClient();
  const [review, setReview] = useState<Review>();
  const [choice, setChoice] = useState<Difference | 'verify'>();
  const [stage, setStage] = useState<Stage>();
  const proposal = new URLSearchParams(window.location.search).get('proposal');
  const [filter, setFilter] = useState(proposal ? 'Approved item' : 'Open PRs');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const preview = useMutation<Review, Error>({
    mutationFn: () => apiRequest(endpoint, { cache: 'no-store' }),
    onSuccess: (data) => {
      setReview(data);
      setPage(0);
    },
  });
  const apply = useMutation<
    Result,
    Error,
    { token: string; action: string; id?: number; url?: string; pull?: number; path?: string }
  >({
    mutationFn: (body) => apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    onSettled: () => {
      setReview(undefined);
      void client.invalidateQueries({ queryKey: ['/api/github/sync-history'] });
      void client.invalidateQueries({ queryKey: ['/api/admin/pending-resources'] });
    },
  });
  const busy = preview.isPending || apply.isPending;
  const paths = useMemo(
    () =>
      Array.from(
        new Set(
          review?.differences.filter((d) => d.id && d.kind !== 'Pending submission').map((d) => d.path),
        ),
      ).sort(),
    [review],
  );
  const { options, items, verify } = useMemo(() => {
    const differences = review?.differences ?? [];
    const options = new Map<string, (Difference | Contribution)[]>([
      ['Open PRs', review?.contributions ?? []],
      ['All resources', differences],
      ['Ready for PR', differences.filter((d) => d.patch)],
      ['Ready to verify', differences.filter((d) => d.verify)],
      ['Flagged synced but different', differences.filter((d) => d.flagged && d.kind !== 'Represented')],
    ]);
    if (proposal) options.set('Approved item', differences.filter(d => d.id === Number(proposal)));
    for (const d of differences) {
      if (!options.has(d.kind)) options.set(d.kind, []);
      options.get(d.kind)!.push(d);
    }
    const keyword = query.trim().toLowerCase();
    const items = (options.get(filter) ?? []).filter(
      (d) => !keyword || JSON.stringify(d).toLowerCase().includes(keyword),
    );
    return { options, items, verify: differences.filter((d) => d.verify).length };
  }, [review, query, filter, proposal]);
  const repo = `https://github.com/${review?.repository}`;
  const error = preview.error ?? apply.error;
  return (
    <Card className="min-w-0">
      <CardHeader>
        {proposal && <p>Preview contributions to check the approved item against the current README.</p>}
        <CardTitle>Contribution review</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm [overflow-wrap:anywhere]">
        <p>
          Compare the canonical README and open pull requests with approved resources, pending submissions and
          edits. Preview makes no changes.
        </p>
        <Button
          disabled={busy}
          onClick={() => {
            apply.reset();
            setReview(undefined);
            preview.mutate();
          }}
        >
          {preview.isPending ? 'Reading GitHub and catalog…' : 'Preview contributions'}
        </Button>
        {error && (
          <p role="alert" className="text-destructive">
            {preview.error ? describeLoadError(preview.error) : describeWriteError(apply.error)}
          </p>
        )}
        {apply.isPending && <p role="status">Rechecking the catalog and GitHub…</p>}
        {apply.data && (
          <p role="status">
            {apply.data.message}{' '}
            {apply.data.url && (
              <a className="underline" href={apply.data.url} target="_blank" rel="noreferrer">
                View PR
              </a>
            )}{' '}
            Refresh the preview for current results.
          </p>
        )}
        {review && (
          <>
            <p>
              <a
                className="underline"
                href={`${repo}/blob/${review.revision}/README.md`}
                target="_blank"
                rel="noreferrer"
              >
                {review.repository} · {review.branch} @ {review.revision.slice(0, 8)}
              </a>{' '}
              · {review.contributions.length} open PRs
            </p>
            {review.warnings.length > 0 && (
              <details>
                <summary>Writes blocked · {review.warnings.length} items need manual review</summary>
                {review.warnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </details>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Review group"
                className="rounded border bg-background p-2"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              >
                {Array.from(options, ([name, rows]) => (
                  <option key={name} value={name}>
                    {name} ({rows.length})
                  </option>
                ))}
              </select>
              <Input
                className="w-full sm:w-64"
                aria-label="Search contributions"
                placeholder="Title, URL, PR or resource ID"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
              {filter === 'Ready to verify' && verify > 0 && !query && !review.warnings.length && (
                <Button disabled={busy} onClick={() => setChoice('verify')}>
                  Verify all {verify} matches
                </Button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" disabled={!page} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span>
                {items.length
                  ? `${page * pageSize + 1}–${Math.min(items.length, (page + 1) * pageSize)} of ${items.length}`
                  : 'No matches'}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * pageSize >= items.length}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
            {items.slice(page * pageSize, (page + 1) * pageSize).map((d) =>
              'number' in d ? (
                <PullDetail
                  key={d.number}
                  pull={d}
                  repo={repo}
                  stage={busy || review.warnings.length ? undefined : setStage}
                />
              ) : (
                <details key={d.id ?? `line-${d.readme[0].line}`} className="border-b py-3">
                  <summary className="cursor-pointer font-medium">
                    {d.kind} · {d.id && `#${d.id} `}
                    {d.title} {d.pulls.length > 0 && `· ${d.pulls.length} PRs`}
                  </summary>
                  <div className="space-y-2 pt-2">
                    <p>{d.url}</p>
                    <p>
                      <strong>Catalog:</strong> {d.id ? `${d.path} · ${d.site}` : 'Not listed'}
                    </p>
                    {d.id && <p>Stored sync flag: {d.flagged ? 'synced' : 'not synced'}</p>}
                    {!d.readme.length && <p>Not in README</p>}
                    {d.readme.map((e) => (
                      <p key={e.line}>
                        <strong>README L{e.line}:</strong> {e.path} · {e.text}
                      </p>
                    ))}
                    {d.notes.map((n) => (
                      <p key={n}>{n}</p>
                    ))}
                    {d.kind === 'README only' &&
                      !d.notes.length &&
                      !d.pulls.length &&
                      !review.warnings.length && (
                        <Button
                          disabled={busy}
                          variant="outline"
                          onClick={() =>
                            setStage({
                              title: d.title,
                              url: d.url,
                              path: paths.includes(d.path) ? d.path : '',
                            })
                          }
                        >
                          Stage for moderation
                        </Button>
                      )}
                    {d.pulls.map((n) => (
                      <a
                        className="mr-3 underline"
                        key={n}
                        target="_blank"
                        rel="noreferrer"
                        href={`${repo}/pull/${n}`}
                      >
                        Open PR #{n}
                      </a>
                    ))}
                    {d.patch && (
                      <>
                        <p className="bg-muted p-2 font-mono">
                          {d.patch.replace ? 'Replace' : 'Insert at'} L{d.patch.line}: {d.patch.text}
                        </p>
                        <Button disabled={busy || !!review.warnings.length} onClick={() => setChoice(d)}>
                          {d.patch.update ? `Update PR #${d.patch.update}` : 'Propose change'}
                        </Button>
                      </>
                    )}
                  </div>
                </details>
              ),
            )}
            <AlertDialog
              open={!!stage}
              onOpenChange={(open) => {
                if (!open) setStage(undefined);
              }}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Create a pending submission?</AlertDialogTitle>
                  <AlertDialogDescription className="[overflow-wrap:anywhere]">
                    {stage?.title} · {stage?.url} from{' '}
                    {stage?.pull ? `unmerged PR #${stage.pull}` : 'the canonical README'}. This saves
                    attribution for moderation without publishing or changing GitHub.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                {stage && (
                  <select
                    className="max-w-full min-w-0 rounded border bg-background p-2"
                    aria-label="Catalog section"
                    value={stage.path}
                    onChange={(e) => setStage({ ...stage, path: e.target.value })}
                  >
                    <option value="">Choose a catalog section</option>
                    {paths.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                )}
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={busy || !stage?.path}
                    onClick={() => {
                      if (stage)
                        apply.mutate({
                          action: 'stage',
                          token: review.token,
                          pull: stage.pull,
                          url: stage.url,
                          path: stage.path,
                        });
                    }}
                  >
                    Create pending submission
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <AlertDialog
              open={!!choice}
              onOpenChange={(open) => {
                if (!open) setChoice(undefined);
              }}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {choice === 'verify' ? 'Mark verified matches synced?' : 'Approve this public PR change?'}
                  </AlertDialogTitle>
                  <AlertDialogDescription className="[overflow-wrap:anywhere]">
                    {choice === 'verify'
                      ? `Recheck all ${verify} matches against ${review.branch} and update their sync flags only.`
                      : `Publish the displayed README change for #${choice?.id} to ${review.repository} on catalog/resource-${choice?.id} and ${choice?.patch?.update ? `update PR #${choice.patch.update}` : 'open a PR'}. Nothing will merge or be marked synced.`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={busy}
                    onClick={() => {
                      if (choice)
                        apply.mutate(
                          choice === 'verify'
                            ? { token: review.token, action: 'verify' }
                            : { token: review.token, action: 'propose', id: choice.id },
                        );
                    }}
                  >
                    Confirm
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </CardContent>
    </Card>
  );
}
