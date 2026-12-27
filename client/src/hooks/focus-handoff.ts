// C6-SWEEP: a control that unmounts (or is replaced) because of its own
// activation must hand keyboard focus to something, or it falls to <body>.

/** Focus an element that may not be naturally focusable (headings, regions). */
export function focusElement(
  el: HTMLElement | null | undefined,
  options?: FocusOptions,
): boolean {
  if (!el || !el.isConnected) return false;
  if (
    !el.hasAttribute("tabindex") &&
    !el.matches("a[href], button, input, select, textarea, [contenteditable]")
  ) {
    el.setAttribute("tabindex", "-1");
  }
  el.focus(options);
  return document.activeElement === el;
}

/** The page's h1, falling back to <main id="main">. */
export function focusPageHeading(options?: FocusOptions): boolean {
  const main = document.getElementById("main");
  return focusElement(main?.querySelector<HTMLElement>("h1") ?? main, options);
}

const SETTLE_MS = 350;
const GIVE_UP_MS = 20000;

// There is one focus, so one pending hand-off: a later one replaces it.
// `control` is what had focus when the pending one started.
let pending: { control: Element; cancel: () => void } | undefined;

/**
 * For a button that stays mounted until an async action succeeds (error-card
 * "Try again", "Start Journey", ...): if it had focus when clicked and later
 * disappears, wait for the DOM to settle (the page typically passes through a
 * loading state first) and, if focus has fallen to <body>, move it to
 * `resolveTarget()` (default: the page h1). Focus the user has since moved
 * elsewhere is never stolen.
 * `options` (e.g. `{ preventScroll: true }`) is passed to the target's focus call.
 * `trigger` may be a container (a card): focus anywhere inside it counts. A
 * container hand-off that starts late (after a save) gives way to one pending
 * for the control the user is on now.
 */
export function handoffFocusOnUnmount(
  trigger: HTMLElement | null,
  resolveTarget?: () => HTMLElement | null | undefined,
  options?: FocusOptions,
): void {
  const control = document.activeElement;
  if (!trigger || !control || !trigger.contains(control)) return;
  if (pending?.control === control && control !== trigger) return;
  pending?.cancel();
  let settle: number | undefined;
  const finish = () => {
    observer.disconnect();
    window.clearTimeout(giveUp);
    window.clearTimeout(settle);
    pending = undefined;
  };
  pending = { control, cancel: finish };
  const giveUp = window.setTimeout(finish, GIVE_UP_MS);
  const observer = new MutationObserver(() => {
    if (trigger.isConnected) return;
    window.clearTimeout(settle);
    settle = window.setTimeout(check, SETTLE_MS);
  });
  const check = () => {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return finish();
    // Still loading: look again shortly.
    if (document.querySelector('#main [aria-busy="true"]')) {
      settle = window.setTimeout(check, SETTLE_MS);
      return;
    }
    finish();
    if (!focusElement(resolveTarget?.(), options)) focusPageHeading(options);
  };
  observer.observe(document.body, { childList: true, subtree: true });
}

/**
 * C6-VX-03: a card's own "remove" button disappears with its card. Call this
 * on click (before the removal) with the button and a selector matching the
 * same control on every card: if the button vanishes and focus is lost, it
 * moves to the next card's equivalent control, else the previous one, else the
 * page heading. Pass `container` (the card) when focus may be on another of its
 * controls.
 */
export function handoffFocusToSiblingControl(
  trigger: HTMLElement,
  selector: string,
  container: HTMLElement = trigger,
): void {
  const peers = Array.from(
    document.querySelectorAll<HTMLElement>(`#main ${selector}`),
  ).filter((el) => el.offsetParent !== null);
  const index = peers.indexOf(trigger);
  if (index < 0) return;
  handoffFocusOnUnmount(container, () => {
    const live = (el: HTMLElement) => el.isConnected && el !== trigger;
    return peers.slice(index + 1).find(live) ?? peers.slice(0, index).reverse().find(live);
  });
}
