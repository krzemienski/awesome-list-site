import type { AroundNavHandler } from "wouter";

/** Set on a tapped link until its page renders; styled in app-bridge.css. */
const PENDING_ATTR = "data-nav-pending";

let cancelPending: (() => void) | undefined;

function clickedLink(): HTMLAnchorElement | null {
  const event = window.event;
  if (event?.type !== "click" || !(event.target instanceof Element)) return null;
  return event.target.closest<HTMLAnchorElement>("a[href]");
}

/**
 * wouter renders the next page synchronously inside the click that asked for
 * it, so on a mid-range phone the screen stayed frozen for 220-500 ms after a
 * tap. For a clicked link, paint the pressed state first and navigate in the
 * task after that frame. Every other navigation (redirects, form submits,
 * URL state) keeps running at once, because its caller may read the new URL.
 *
 * The newest navigation wins: a second tap, a direct navigate or Back/Forward
 * drops a link that is still waiting for its frame.
 */
export const navigateAfterFeedback: AroundNavHandler = (navigate, to, options) => {
  cancelPending?.();
  const link = clickedLink();
  if (!link || document.visibilityState === "hidden") {
    navigate(to, options);
    return;
  }

  let timer = 0;
  const cancel = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    window.removeEventListener("popstate", cancel);
    link.removeAttribute(PENDING_ATTR);
    cancelPending = undefined;
  };
  const go = () => {
    cancel();
    navigate(to, options);
  };
  link.setAttribute(PENDING_ATTR, "");
  // A frame may never come (tab hidden right after the tap), so go anyway.
  timer = window.setTimeout(go, 100);
  const frame = requestAnimationFrame(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(go, 0);
  });
  window.addEventListener("popstate", cancel);
  cancelPending = cancel;
};
