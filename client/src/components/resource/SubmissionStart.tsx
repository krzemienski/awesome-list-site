import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { safeGetItem, safeSetItem, safeRemoveItem } from '@/lib/safeStorage';
import { apiFetch } from '@/lib/api-fetch';
import { useDebounce } from '@/hooks/useDebounce';
import { DuplicateLink, type Duplicate } from './DuplicateUrl';
import { trackSubmitStepCompleted, trackSubmitValidationFailed } from '@/lib/analytics';

export const LINK_DRAFT = 'submit-link-draft';

export function useDuplicateCheck(url: string) {
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null);
  const delayed = useDebounce(url, 500);
  useEffect(() => {
    setDuplicate(null);
    if (delayed !== url || !url.trim().startsWith('https://')) return;
    let cancelled = false;
    void apiFetch(`/api/resources/check-url?url=${encodeURIComponent(url.trim())}`)
      .then(async response => {
        if (!response.ok) return;
        const result: Duplicate & { exists: boolean } = await response.json();
        if (!cancelled && result.exists) setDuplicate(result);
      }).catch(() => { /* The final submission still checks uniqueness. */ });
    return () => { cancelled = true; };
  }, [url, delayed]);
  return { duplicate, setDuplicate };
}

export function DuplicateNotice({ duplicate }: { duplicate: Duplicate }) {
  return <div role="status" className="text-sm font-medium">
    <p>{duplicate.message}</p>
    <DuplicateLink id={duplicate.conflictingResourceId} />
  </div>;
}

export function SubmissionStart({ validate }: { validate: (value: string) => string | undefined }) {
  const [url, setUrl] = useState(() => safeGetItem(LINK_DRAFT) ?? '');
  const [error, setError] = useState<string>();
  const { duplicate } = useDuplicateCheck(url);
  return <form className="space-y-4" method="post" noValidate data-testid="alert-login-required" onSubmit={event => {
    event.preventDefault();
    const problem = validate(url);
    if (problem) {
      setError(problem);
      trackSubmitValidationFailed('url', 'client');
      return;
    }
    if (duplicate) return;
    if (safeGetItem(LINK_DRAFT) !== url) {
      setError('Storage is unavailable. Copy your link before signing in.');
      return;
    }
    trackSubmitStepCompleted('link_saved');
    window.location.assign('/sign-in?redirect_url=%2Fsubmit');
  }}>
    <label className="font-medium" htmlFor="start-url">Resource URL</label>
    <Input type="url" id="start-url" placeholder="https://" autoComplete="url" value={url} data-testid="input-url"
      aria-invalid={!!error} onChange={event => {
        const value = event.target.value;
        setUrl(value);
        setError(undefined);
        if (value) safeSetItem(LINK_DRAFT, value);
        else safeRemoveItem(LINK_DRAFT);
      }} />
    {error && <p role="alert">{error}</p>}
    {duplicate && <DuplicateNotice duplicate={duplicate} />}
    <p className="text-sm text-muted-foreground">Your link stays on this device. Sign in to add details and send it for review.</p>
    <Button type="submit" disabled={!!duplicate}>Save link and sign in</Button>{' '}
    <a className="inline-flex items-center min-h-11 underline" href="/sign-in?redirect_url=%2Fsubmit" data-testid="link-login">Sign in separately</a>
  </form>;
}
