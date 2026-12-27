import { requestedReturnPath } from "@/lib/returnUrl";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

/** A new account lands where Home offers the optional onboarding invitation. */
export const NEW_MEMBER_LANDING = `${basePath}/?context=account&welcome=1`;

/** `path` plus the validated ?redirect_url= of this page, so a hop keeps the destination. */
export function withReturnPath(path: string, extra = ""): string {
  const params = new URLSearchParams(extra);
  const requested = requestedReturnPath();
  if (requested) params.set("redirect_url", requested);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** The two arguments Clerk hands a `finalize({ navigate })` callback. */
interface FinalizeNavigateArgs {
  session: { currentTask?: { key: string } | null };
  decorateUrl: (url: string) => string;
}

/** wouter's setLocation prepends the base itself, so a full path must lose it. */
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

/**
 * Where a completed sign-in goes: a pending session task first, else the
 * validated ?redirect_url=, else the fallback. Clerk's decorateUrl may return
 * an absolute URL (cookie sync across origins), which needs a real navigation;
 * a relative one stays inside the SPA. It replaces the sign-in entry: that page
 * sends signed-in visitors on, so Back could never get past it.
 */
export function navigateAfterAuth(
  { session, decorateUrl }: FinalizeNavigateArgs,
  setLocation: (to: string, options?: { replace?: boolean }) => void,
  fallbackPath = "/",
): void {
  const task = session.currentTask;
  const target = task
    ? `${basePath}/sign-in/tasks/${task.key}`
    : (requestedReturnPath() ?? fallbackPath);
  const decorated = decorateUrl(target);
  if (/^https?:\/\//.test(decorated)) {
    window.location.assign(decorated);
    return;
  }
  setLocation(stripBase(decorated), { replace: true });
}

/**
 * An in-app auth link (for wouter's Link, which adds the base itself) that
 * keeps the current query, so redirect_url and any invitation ticket survive,
 * but explicitly selects Clerk for recovery and additional methods.
 */
export function standardFormHref(pathname: "/sign-in" | "/sign-up"): string {
  const params = new URLSearchParams(window.location.search);
  if (pathname === "/sign-in") params.set("form", "clerk");
  else params.delete("form");
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}`;
}

/** Where an OAuth provider sends the visitor back to, handled by SsoCallback. */
export function ssoCallbackUrl(): string {
  return withReturnPath(`${basePath}/sign-in/sso-callback`, "form=custom");
}

/** Where an OAuth sign-in lands once complete: the validated return path or Home. */
export function ssoRedirectUrl(): string {
  return requestedReturnPath() ?? `${basePath}/`;
}
