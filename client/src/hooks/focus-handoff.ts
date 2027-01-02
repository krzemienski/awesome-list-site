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
    !el.matches("a[href], button, input, select, textarea, summary, [contenteditable]")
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

/**
 * For a button that stays mounted until an async action succeeds (error-card
 * "Try again", "Start Journey", ...): if it had focus when clicked and later
 * disappears, wait for the DOM to settle (the page typically passes through a
 * loading state first) and, if focus has fallen to <body>, move it to
 * `resolveTarget()` (default: the page h1). Focus the user has since moved
 * elsewhere is never stolen.
 * `options` (e.g. `{ preventScroll: true }`) is passed to the target's focus call.
 * `trigger` may be a container (a card): focus anywhere inside it counts.
 */
export function handoffFocusOnUnmount(
  trigger: HTMLElement | null,
  resolveTarget?: () => HTMLElement | null | undefined,
  options?: FocusOptions,
): void {
  if (!trigger?.contains(document.activeElement)) return;
  let settle: number | undefined;
  const finish = () => {
    observer.disconnect();
    window.clearTimeout(giveUp);
    window.clearTimeout(settle);
  };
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

const PRESSES = ["pointerdown", "wheel", "touchmove"] as const;
const SCROLL_KEYS = /^(Page|Home|End|Arrow[UD])/;

/**
 * For an Undo in a toast that brings a removed card back: call on click, then
 * call the result once the restore has succeeded. It focuses `selector` when
 * that renders, unless the person has moved since (a press, a scroll, or a key
 * that moved focus or scrolls the page). Nothing happens on a page where `selector` never renders.
 */
export function followRestoredControl(selector: string): () => void {
  if (!document.activeElement?.closest(".system-toast-viewport")) return () => undefined;
  let keyed = false;
  let moved = false;
  const onKey = (event: KeyboardEvent) => {
    keyed = true;
    moved ||= SCROLL_KEYS.test(event.key);
  };
  // The toast's own hand-back moves focus with no key pressed.
  const onFocus = () => { moved ||= keyed; };
  const onPress = () => { moved = true; };
  // Focusing the control would scroll back to it.
  const passive = { capture: true, passive: true };
  const stop = () => {
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("focusin", onFocus, true);
    PRESSES.forEach((type) => document.removeEventListener(type, onPress, true));
  };
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("focusin", onFocus, true);
  PRESSES.forEach((type) => document.addEventListener(type, onPress, passive));
  // A restore that fails never calls back.
  const expire = window.setTimeout(stop, GIVE_UP_MS);
  return () => {
    const giveUp = Date.now() + 5000;
    const tick = () => {
      const target = document.querySelector<HTMLElement>(selector);
      if (!moved && !target && Date.now() < giveUp) {
        requestAnimationFrame(tick);
        return;
      }
      if (!moved) focusElement(target);
      window.clearTimeout(expire);
      stop();
    };
    requestAnimationFrame(tick);
  };
}

const MOVES = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

/** Watches from now on; the returned function says whether the person has scrolled, pressed or typed since. */
export function watchForMove(): () => boolean {
  let moved = false;
  const stop = () => MOVES.forEach((type) => document.removeEventListener(type, onMove, true));
  const onMove = () => {
    moved = true;
    stop();
  };
  MOVES.forEach((type) => document.addEventListener(type, onMove, { capture: true, passive: true }));
  return () => {
    stop();
    return moved;
  };
}
