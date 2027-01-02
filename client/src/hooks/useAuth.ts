import { useEffect, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ClerkLoadError, ClerkStandInError, SIGN_OUT_ASKED_KEY, hasClerkSessionHint, whenClerkLoaded } from '@/lib/clerk-bridge';
import { queryClient, ApiError, renewSessionToken } from '@/lib/queryClient';
import { notifyCrossTabSync } from '@/lib/crossTabSync';
import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';
import { forgetPrivateSearches, settlePrivateSearches } from '@/lib/private-search';
import { mpIdentify, mpReset, optOutMixpanel } from '@/lib/mixpanel';
import { phIdentify, phReset, optOutPosthog } from '@/lib/posthog';
import { optOutAmplitude } from '@/lib/amplitude';
import { optOutGA, trackLoggedOut } from '@/lib/analytics';
import { startAnalyticsOnThisPage } from '@/lib/analytics-start';
import { hasOwnerSessionHint, isAdminAnalyticsSession, setAdminAnalyticsSession } from '@/lib/analytics-suppression';
import { useToast } from '@/hooks/use-toast';
import type { AuthMethod } from '@shared/schema';
import { apiFetch } from "@/lib/api-fetch";

// Set while signOutAndVerify runs: its caller clears, after its own event.
let signingOut = false;

// The server only checks the token, which outlives an ended session by up to a
// minute, so an early "still this member" proves nothing.
const ASKED_SETTLED_AFTER_MS = 120_000;

/** Another member signing in must not inherit the drafts of one who asked to leave. */
function settleAskedSignOutFor(userId: string | undefined): void {
  const asked = safeGetItem(SIGN_OUT_ASKED_KEY);
  if (!asked || !userId) return;
  const [member, askedAt] = asked.split(' ');
  if (userId !== member) clearSignedInClientState();
  else if (Date.now() - Number(askedAt) > ASKED_SETTLED_AFTER_MS) safeRemoveItem(SIGN_OUT_ASKED_KEY);
}

/**
 * The answer to a sign-out request can be lost after the session has ended.
 * Clerk says so later, and then this device clears as a sign-out does. Only
 * after a press of Sign out, and it never ends or touches a session.
 */
export function settleEndedSession(): void {
  if (!signingOut && safeGetItem(SIGN_OUT_ASKED_KEY)) clearSignedInClientState();
}

/**
 * Per-device state that belongs to the person who just signed out: the
 * private submit drafts, analytics identities, and other tabs' auth view.
 * Every sign-out path (account menu and the /logout route) runs this.
 */
export function clearSignedInClientState(): void {
  safeRemoveItem(SIGN_OUT_ASKED_KEY);
  safeRemoveItem('submit-resource-draft');
  safeRemoveItem('submit-link-draft');
  forgetPrivateSearches();
  mpReset();
  phReset();
  // Every sign-out path ends with a full reload, so a visitor's analytics
  // start again on the next page.
  setAdminAnalyticsSession(false);
  notifyCrossTabSync();
}

// Whether this tab has stopped its vendor SDKs for an admin session. The
// localStorage marker is shared by every tab, so it cannot tell a tab that
// started its SDKs as a visitor before another tab set it.
let vendorsStoppedForAdmin = false;

/**
 * Admin sessions send nothing to any analytics tool. The marker makes the
 * next load quiet before auth resolves. Each tab that learns the user is an
 * admin stops the SDKs it already started under a visitor's grant; when a
 * non-admin account replaces an admin marker, the SDKs start again (each
 * init still checks consent and QA paths).
 */
function syncAdminAnalytics(role: string | undefined): boolean {
  const isAdmin = role === 'admin';
  const markerChanged = setAdminAnalyticsSession(isAdmin);
  if (isAdmin && !vendorsStoppedForAdmin) {
    vendorsStoppedForAdmin = true;
    optOutGA();
    optOutMixpanel();
    optOutPosthog();
    optOutAmplitude();
  } else if (!isAdmin && (markerChanged || vendorsStoppedForAdmin)) {
    vendorsStoppedForAdmin = false;
    // This page's view was dropped while the marker suppressed it.
    startAnalyticsOnThisPage();
  }
  return isAdmin;
}

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  firstName?: string | null;
  lastName?: string | null;
  avatar?: string;
  provider?: string;
  role?: string;
  createdAt?: string;
  // Run22 BUG-020: pending private account-deletion request (null = none).
  deletionRequestedAt?: string | null;
  authMethod: AuthMethod;
}

interface AuthResponse {
  user: AuthUser | null;
  isAuthenticated: boolean;
}

const LOGOUT_REQUEST_TIMEOUT_MS = 5_000;

function logoutRequestSignal(): AbortSignal {
  return AbortSignal.timeout(LOGOUT_REQUEST_TIMEOUT_MS);
}

/**
 * End both kinds of session, then confirm the server no longer sees one.
 * Every sign-out path (account menu and the /logout route) runs this.
 */
export async function signOutAndVerify(): Promise<void> {
  // A direct /logout load presses before it knows who is signed in.
  const asking = queryClient.getQueryData<AuthResponse>(['/api/auth/user']) ?? await Promise.race([
    queryClient.ensureQueryData<AuthResponse>({ queryKey: ['/api/auth/user'], queryFn: fetchAuthUser }).catch(() => null),
    new Promise<null>((resolve) => { setTimeout(resolve, LOGOUT_REQUEST_TIMEOUT_MS, null); }),
  ]);
  if (asking?.user?.authMethod === 'clerk') safeSetItem(SIGN_OUT_ASKED_KEY, `${asking.user.id} ${Date.now()}`);
  signingOut = true;
  try {
    await endSessions();
  } finally {
    signingOut = false;
  }
}

async function endSessions(): Promise<void> {
  // End the owner password session too (no-op for Clerk-only sessions), or
  // the server would still see the admin after Clerk signs out.
  await apiFetch('/api/auth/admin-logout', {
    method: 'POST',
    credentials: 'include',
    signal: logoutRequestSignal(),
  });
  // Clerk loads on demand (backlog X-03); waiting for it to load matters on a
  // direct /logout load, where signOut() would otherwise only queue
  // (C3-V3-02). The bridged signOut skips Clerk's after-sign-out navigation;
  // callers do the full reload once the server confirms.
  const clerk = await whenClerkLoaded();
  await clerk.signOut(() => {
    // Clerk's answer came after the failure was shown: the session is over.
    trackLoggedOut('this_device');
    clearSignedInClientState();
    window.location.assign('/');
  });
  let authState: { isAuthenticated?: boolean } | null = null;
  try {
    const authCheck = await apiFetch('/api/auth/user', {
      credentials: 'include',
      cache: 'no-store',
      signal: logoutRequestSignal(),
    });
    if (authCheck.ok) authState = await authCheck.json();
  } catch {
    // No answer from our server: handled with a refused one below.
  }
  if (authState?.isAuthenticated === false) return;
  // Clerk has ended the session even though our server could not be asked, so
  // this device's private state goes. A "still signed in" answer keeps it.
  if (!authState) clearSignedInClientState();
  throw new Error('The server could not confirm that your session ended');
}

/** "Sign out all devices" failed at the server: its reason, when it gave one. */
class SignOutAllError extends Error {
  constructor(reason = 'Signing out all devices could not be confirmed') {
    super(reason);
  }
}

/** What a failed sign-out says, in the account menu and on /logout. */
export function signOutFailureMessage(error: unknown): string {
  if (error instanceof SignOutAllError) {
    const reason = `${error.message.replace(/\.$/, '')}.`;
    return /try again/i.test(reason) ? reason : `${reason} Try again.`;
  }
  // Whatever failed, the session may or may not have ended: claim neither.
  const doubt = 'You may still be signed in on this device.';
  if (error instanceof ClerkLoadError) {
    return `${error.message}. ${doubt} Open this site in a new tab and sign out there.`;
  }
  return navigator.onLine
    ? `${doubt} Try again.`
    : `You're offline. ${doubt} Check your connection and try again.`;
}

/**
 * Task #307 (Clerk migration): sessions are Clerk cookies now, but the app's
 * identity endpoint stays /api/auth/user — it overlays app-specific columns
 * (role, deletionRequestedAt, joined display name) that Clerk doesn't own.
 * The hook's return surface is unchanged; only the sign-out path switched
 * from POST /api/auth/logout to Clerk's signOut().
 */
async function requestAuthUser(): Promise<AuthResponse> {
  const res = await apiFetch('/api/auth/user', { credentials: 'include' });
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new ApiError(res.status, text);
  }
  return await res.json();
}

// C3-V5A-07 (cycle-4 reverify): the server answers an expired __session cookie with 200
// {isAuthenticated:false}, not a 401. After a drop longer than staleTime this
// refetch ran before Clerk refreshed the cookie and signed a live admin out.
// When Clerk still holds a session, refresh the token and ask once more.
//
// A browser with no Clerk session hint and no owner-session marker cannot be
// signed in, so it skips the request (every anonymous document load used to
// pay one). The owner password cookie (`av_admin_session`) is HttpOnly and
// invisible here; its script-readable twins are the `av_admin_hint` cookie
// (set by the owner sign-in, cleared with the session cookie) and the
// `analytics-admin-session` marker (also set by any /api/auth/user answer with
// role admin, cleared on every sign-out). Both vanish with site data, and
// owner cookies minted before the hint existed have neither, so /admin always
// asks the server.
const SIGNED_OUT: AuthResponse = { user: null, isAuthenticated: false };

async function fetchAuthUser(): Promise<AuthResponse> {
  const auth = await readAuthUser();
  settlePrivateSearches(auth.user?.id);
  settleAskedSignOutFor(auth.user?.id);
  return auth;
}

async function readAuthUser(): Promise<AuthResponse> {
  const onAdminRoute = /^\/admin(\/|$)/.test(window.location.pathname);
  if (!onAdminRoute && !hasClerkSessionHint() && !hasOwnerSessionHint() && !isAdminAnalyticsSession()) {
    return SIGNED_OUT;
  }
  const auth = await requestAuthUser();
  if (auth.isAuthenticated || !(await renewSessionToken())) return auth;
  return requestAuthUser();
}

export function useAuth() {
  const { toast } = useToast();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [logoutRetry, setLogoutRetry] = useState<'none' | 'here' | 'reload'>('none');
  const { data, isLoading, isFetching, error, refetch } = useQuery<AuthResponse>({
    queryKey: ['/api/auth/user'],
    queryFn: fetchAuthUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error: unknown) => {
      // Don't retry on 401 - user is simply not authenticated
      if (error && typeof error === 'object' && 'status' in error && (error as { status: number }).status === 401) return false;
      return failureCount < 2;
    },
    // NB-028 (run18): failed auth checks stay failed until the user explicitly
    // retries (refetchAuth) or navigates with a full reload — retryOnMount
    // used to produce a remount/refetch storm behind a permanent skeleton.
    retryOnMount: false,
  });

  // Task #232: Mixpanel identity — identify on login AND session restore
  // (any render where an authed user is present). mpIdentify de-dupes by user
  // id internally, so this effect firing across many useAuth() consumers is
  // harmless. Reset lives in the logout mutation below.
  const authedUser = data?.user ?? null;
  useEffect(() => {
    if (authedUser?.id && !syncAdminAnalytics(authedUser.role)) {
      const identity = {
        id: authedUser.id,
        role: authedUser.role,
        createdAt: authedUser.createdAt,
      };
      mpIdentify(identity);
      phIdentify(identity);
    }
    // Identify once per signed-in user id (session start/restore), not on
    // every profile-field refetch. Admins are never identified.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authedUser?.id]);

  const finishLogout = (scope: 'this_device' | 'all_devices') => {
      // Before clearSignedInClientState resets the analytics identities, so
      // the event is attributed to the account that signed out.
      trackLoggedOut(scope);
      // Clear auth cache only after the server confirms invalidation.
      void queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.setQueryData(['/api/auth/user'], { user: null, isAuthenticated: false });
      clearSignedInClientState();
      window.location.href = '/';
  };

  const handleLogoutError = (error: Error) => {
    const message = signOutFailureMessage(error);
    setLogoutError(message);
    // Nothing in this tab can fetch the sign-in code again, and only a full
    // page load replaces a stood-in client.
    setLogoutRetry(error instanceof ClerkLoadError ? 'none' : error instanceof ClerkStandInError ? 'reload' : 'here');
    toast({
      title: 'Sign out failed',
      description: message,
      variant: 'destructive',
      duration: Infinity,
    });
  };

  const logoutMutation = useMutation({
    mutationFn: async () => {
      toast({ title: 'Signing out…', duration: Infinity });
      await signOutAndVerify();
    },
    onSuccess: () => finishLogout('this_device'),
    onError: handleLogoutError,
  });

  // "Sign out all devices": revoke every Clerk session server-side, then end
  // the local one. The server call must come first — after revocation the
  // local session is already dead, signOut() just clears the client state.
  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      toast({ title: 'Signing out…', duration: Infinity });
      const response = await apiFetch('/api/auth/logout-all', {
        method: 'POST',
        credentials: 'include',
        signal: logoutRequestSignal(),
      }).catch(() => { throw new SignOutAllError(); });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        // Only these two say something the member can use; a generic
        // "Unauthorized" or "Internal Server Error" does not.
        const useful = response.status === 429 || (response.status === 502 && body?.sessionsActive);
        throw new SignOutAllError(useful ? body?.message : undefined);
      }
      await signOutAndVerify();
    },
    onSuccess: () => finishLogout('all_devices'),
    onError: handleLogoutError,
  });

  return {
    user: data?.user ?? null,
    isLoading,
    // True while a "not signed in" answer could still turn into "signed in":
    // the first check is in flight, or an anonymous answer is being re-asked
    // (Clerk restoring a session invalidates the cache after the first load).
    // Click-time auth gates must wait this out instead of treating the
    // provisional `isAuthenticated: false` as a signed-out visitor.
    isAuthPending: isLoading || (isFetching && !data?.isAuthenticated),
    isAuthenticated: data?.isAuthenticated ?? false,
    error,
    refetchAuth: refetch,
    logout: logoutMutation.mutate,
    logoutAll: logoutAllMutation.mutate,
    logoutError,
    retryLogout: logoutRetry === 'here' ? logoutMutation.mutate
      : logoutRetry === 'reload' ? () => window.location.assign('/logout') : undefined,
    isLoggingOut: logoutMutation.isPending || logoutAllMutation.isPending,
  };
}
