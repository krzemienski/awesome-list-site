import { useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

// Replay once with the settled render's closures, never the provisional guest
// handler. Navigation cancels an intent; repeated clicks replace it.
export function useAuthAction<T extends unknown[]>(action: (...args: T) => void) {
  const { isAuthPending, error, refetchAuth } = useAuth();
  const { toast } = useToast();
  const queued = useRef<{ url: string; args: T } | null>(null);
  const run = (...args: T) => {
    if (isAuthPending) {
      queued.current = { url: window.location.href, args };
    } else if (error) {
      toast({ title: 'Could not check your account. Please try again.', variant: 'destructive' });
      void refetchAuth();
    } else {
      action(...args);
    }
  };
  useEffect(() => {
    if (isAuthPending || !queued.current) return;
    const { url, args } = queued.current;
    queued.current = null;
    if (url === window.location.href) run(...args);
  });
  return run;
}
