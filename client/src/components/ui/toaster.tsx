import { useEffect, useRef, type RefObject } from "react";
import { useToast } from "@/hooks/use-toast";
import { focusElement, focusPageHeading, handoffFocusOnUnmount } from "@/hooks/focus-handoff";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";

const CONTROLS = "a[href], button:not([disabled]), input:not([disabled]), select, textarea";

/** The first visible control beside one that is gone; null once that means "the whole page". */
function controlNear(ancestors: HTMLElement[]) {
  const box = ancestors.find((el) => el.isConnected);
  if (!box || box.contains(document.getElementById("main"))) return null;
  return Array.from(box.querySelectorAll<HTMLElement>(CONTROLS)).find(
    (el) => el.getClientRects().length > 0,
  );
}

/**
 * A toast that closes while it holds focus leaves it on Radix's viewport, and
 * the next Tab restarts at the top of the page. Send it back to the control the
 * person entered the notifications from. Focus outside them is never moved.
 */
function useToastFocusReturn(toasts: ReturnType<typeof useToast>["toasts"]) {
  const viewportRef = useRef<HTMLOListElement>(null);
  const originRef = useRef<HTMLElement[]>([]); // that control, then its ancestors
  const openIdsRef = useRef<string[]>([]);

  useEffect(() => {
    // The region around the list also holds Radix's Tab proxies.
    const region = viewportRef.current?.parentElement;
    if (!region) return;
    const outside = (el: EventTarget | null): el is HTMLElement =>
      el instanceof HTMLElement && !region.contains(el);
    const enter = ({ relatedTarget }: FocusEvent) => {
      if (!outside(relatedTarget)) return;
      originRef.current = [];
      for (let el: HTMLElement | null = relatedTarget; el; el = el.parentElement) {
        originRef.current.push(el);
      }
    };
    // Leaving for another control forgets the way back. A window blur has no
    // relatedTarget, so switching tabs keeps it.
    const leave = ({ relatedTarget }: FocusEvent) => {
      if (outside(relatedTarget)) originRef.current = [];
    };
    // So does a click elsewhere, including one on nothing focusable.
    const press = ({ target }: PointerEvent) => {
      if (target instanceof Node && !region.contains(target)) originRef.current = [];
    };
    region.addEventListener("focusin", enter);
    region.addEventListener("focusout", leave);
    document.addEventListener("pointerdown", press, true);
    return () => {
      region.removeEventListener("focusin", enter);
      region.removeEventListener("focusout", leave);
      document.removeEventListener("pointerdown", press, true);
    };
  }, []);

  useEffect(() => {
    const open = toasts.filter((t) => t.open !== false).map((t) => t.id);
    const before = openIdsRef.current;
    openIdsRef.current = open;
    const viewport = viewportRef.current;
    if (before.every((id) => open.includes(id))) return;
    if (!viewport?.parentElement?.contains(document.activeElement)) return;
    const quiet = { preventScroll: true };
    // Another toast that was already up stays: keep the person among the
    // notifications. One that replaces the closed toast does not count, or
    // Undo would park focus on "Bookmark restored".
    if (before.some((id) => open.includes(id))) {
      focusElement(viewport.querySelector<HTMLElement>('li[data-state="open"]'), quiet);
      return;
    }
    const [from, ...around] = originRef.current;
    if (focusElement(from, quiet)) {
      handoffFocusOnUnmount(from, () => controlNear(around), quiet);
    } else if (!focusElement(controlNear(around), quiet)) {
      focusPageHeading(quiet);
    }
  }, [toasts]);

  return viewportRef;
}

const FOCUS_GAP = 16;

/**
 * Keeps the toasts from covering the control in use. A new toast that would
 * cover it (it has focus, by keyboard, click or tap) goes above it, and then
 * stays there: a toast that moves takes Undo away from the finger. If that
 * control was in a dialog, it is placed again for the one behind it once the
 * dialog has closed. Later it moves only for a control that shows keyboard
 * focus, and never once the person has moved the pointer or focus onto it. The
 * page is not scrolled instead: at its end nothing is left to scroll.
 */
function useToastsClearOfFocus(viewportRef: RefObject<HTMLOListElement>) {
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    // Its measured place must be its final one. The reduced-motion styles give
    // every element a very short transition, which would lag behind a lift.
    viewport.style.transitionProperty = "none";
    let lifted = 0;
    const lift = (distance: number) => {
      lifted = distance;
      viewport.style.transform = distance ? `translateY(${-distance}px)` : "";
    };
    let lastUsed: Element | null = null;
    let pressed: Element | null = null;
    let isNew = false;
    let reached = false; // the pointer moved onto a toast, rather than resting where one appeared
    let placedInDialog: Element | null = null; // the dialog control a new toast was placed for
    let frame = 0;
    const place = () => {
      // That dialog has closed since: place the toast for the control behind it.
      const dialogClosed = placedInDialog !== null && !placedInDialog.isConnected && !reached;
      const firstTime = isNew || dialogClosed;
      isNew = false;
      if (!viewport.querySelector("li")) return lift(0);
      if (viewport.parentElement?.contains(document.activeElement)) return;
      if (!firstTime && reached && viewport.querySelector("li:hover")) return;
      // A button that disables itself drops its focus; it is still the one in use.
      // Safari does not focus a tapped button: focus stays on the page or on the
      // region around it, and the button pressed is the one in use.
      const focused = document.activeElement;
      const control = pressed && focused?.contains(pressed) ? pressed
        : focused === document.body ? lastUsed : focused;
      if (!firstTime && !control?.matches(":focus-visible")) return;
      if (firstTime) placedInDialog = control?.closest("[role=dialog], [role=alertdialog]") ? control : null;
      if (!control?.isConnected) return lift(0);
      const toasts = viewport.getBoundingClientRect();
      const covers = (box: DOMRect, distance: number) =>
        box.right > toasts.left && box.left < toasts.right &&
        box.bottom > toasts.top + lifted - distance && box.top < toasts.bottom + lifted - distance;
      const used = control.getBoundingClientRect();
      if (!firstTime && !covers(used, lifted)) return;
      // A form can move focus to a field: keep clear of the button pressed, too.
      const boxes = pressed?.isConnected && pressed !== control ? [used, pressed.getBoundingClientRect()] : [used];
      const places = [0, ...boxes.map((box) => toasts.bottom + lifted - box.top + FOCUS_GAP)]
        .filter((distance) => distance === 0 || (distance > 0 && toasts.top + lifted - distance >= 0));
      lift(places.find((distance) => !boxes.some((box) => covers(box, distance))) ??
        places.find((distance) => !covers(used, distance)) ?? 0);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const used = ({ target }: FocusEvent) => {
      if (target instanceof Element && !viewport.parentElement?.contains(target)) lastUsed = target;
      schedule();
    };
    const arrived = new MutationObserver((changes) => {
      if (changes.some(({ addedNodes }) => addedNodes.length > 0)) {
        isNew = true;
        placedInDialog = null;
        reached = false;
      }
      schedule();
    });
    arrived.observe(viewport, { childList: true });
    // Rows that leave after an action move the focused control.
    const changed = new MutationObserver(() => {
      if (viewport.childElementCount > 0) schedule();
    });
    changed.observe(document.body, { childList: true, subtree: true });
    const reach = () => { reached = true; };
    const press = ({ target }: MouseEvent) => {
      if (target instanceof Element && !viewport.contains(target)) pressed = target.closest("button, a[href]");
    };
    document.addEventListener("click", press, true);
    viewport.addEventListener("pointermove", reach);
    viewport.addEventListener("pointerdown", reach);
    document.addEventListener("focusin", used);
    document.addEventListener("scrollend", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      arrived.disconnect();
      changed.disconnect();
      document.removeEventListener("click", press, true);
      viewport.removeEventListener("pointermove", reach);
      viewport.removeEventListener("pointerdown", reach);
      document.removeEventListener("focusin", used);
      document.removeEventListener("scrollend", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [viewportRef]);
}

export function Toaster() {
  const { toasts } = useToast();
  const viewportRef = useToastFocusReturn(toasts);
  useToastsClearOfFocus(viewportRef);

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          // BUG-052 (run26): toasts carrying an action must not vanish before
          // the action can be used (WCAG 2.2.1) — they persist until dismissed
          // (swipe, Esc/F6 hotkey, close button, or clicking the action).
          // A caller's duration never overrides this (MB-04). Plain
          // informational toasts keep their duration or the default.
          <Toast key={id} {...props} duration={action ? Infinity : props.duration}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && <ToastDescription>{description}</ToastDescription>}
            </div>
            {action}
            {/* Persistent (actionable) toasts always show the close button —
                hover-only affordances don't exist on touch. */}
            <ToastClose
              className={
                action
                  ? "system-toast__close--persistent opacity-100 pointer-events-auto"
                  : undefined
              }
            />
          </Toast>
        );
      })}
      <ToastViewport ref={viewportRef} />
    </ToastProvider>
  );
}
