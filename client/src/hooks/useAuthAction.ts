import { useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

// Replay once with the settled render's closures, never the provisional guest
// handler. Navigation cancels an intent; repeated clicks replace it.
export function useAuthAction<T extends unknown[]>(action: (...args: T) => void) {
  const { isAuthPending, error, refetchAuth } = useAuth();
  const { toast } = useToast();
  const queued = useRef<{ url: string; args: T } | null>(null);
  const notice = useRef<ReturnType<typeof setTimeout>>();
  const dismissNotice = useRef<() => void>();
  const endNotice = () => {
    clearTimeout(notice.current);
    dismissNotice.current?.();
    notice.current = undefined;
    dismissNotice.current = undefined;
  };
  useEffect(() => endNotice, []);
  const run = (...args: T) => {
    if (isAuthPending) {
      queued.current = { url: window.location.href, args };
      // Say why nothing has happened yet, once, if the check is slow.
      notice.current ??= setTimeout(() => {
        dismissNotice.current = toast({
          title: 'Checking your sign-in…',
          description: 'Your action will continue in a moment.',
          duration: Infinity,
        }).dismiss;
      }, 600);
    } else if (error) {
      toast({ title: 'Could not check your account. Please try again.', variant: 'destructive' });
      void refetchAuth();
    } else {
      action(...args);
    }
  };
  useEffect(() => {
    if (isAuthPending || !queued.current) return;
    endNotice();
    const { url, args } = queued.current;
    queued.current = null;
    if (url === window.location.href) run(...args);
  });
  return run;
}
