import { ApiError } from '@/lib/queryClient';

export interface Duplicate {
  message: string;
  conflictingResourceId: number | null;
}

export function duplicateFrom(error: unknown): Duplicate | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  try {
    const body = JSON.parse(error.body) as Duplicate & { error?: string };
    return body.error === 'duplicate_url' ? body : null;
  } catch {
    return null;
  }
}

export function DuplicateLink({ id, admin = false }: { id?: number | null; admin?: boolean }) {
  if (!id && admin) return null;
  const href = !id ? '/contributions' : admin ? `/admin/resources?resourceId=${id}` : `/resource/${id}`;
  return <a className="underline inline-flex items-center min-h-11" target="_blank" rel="noopener noreferrer" href={href}>
    {id ? 'View existing resource' : 'View my contributions'} (new tab)
  </a>;
}
