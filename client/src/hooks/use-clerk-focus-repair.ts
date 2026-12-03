import * as React from "react";

const REPAIR_WINDOW_MS = 3000;
const FOCUSABLE_FIELD = "input, button, select, textarea";

function isUnfocused(): boolean {
  const active = document.activeElement;
  return !active || active === document.body;
}

/**
 * Clerk's prebuilt cards disable the field that has focus while a submit is in
 * flight, and its own refocus afterwards is a no-op, so a rejected submit
 * leaves keyboard focus on <body>. When a control that became disabled loses
 * focus to nothing, wait for the request to settle (the control is enabled
 * again) and, if focus is still nowhere, return it to the first invalid field,
 * else to the control that lost it. Gives up after a short window, on route
 * change, or as soon as focus lands anywhere else.
 */
export function useClerkFocusRepair(): (card: HTMLElement | null) => void {
  const [card, setCard] = React.useState<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!card) return;

    let stop: (() => void) | null = null;

    const onFocusOut = (event: FocusEvent) => {
      const lost = event.target;
      if (event.relatedTarget || stop) return;
      if (!(lost instanceof HTMLElement) || !lost.matches(FOCUSABLE_FIELD)) return;

      const startPath = window.location.pathname;
      let wasDisabled = lost.matches(":disabled");

      const settle = () => {
        if (!isUnfocused() || window.location.pathname !== startPath) {
          stop?.();
          return;
        }
        const disabled = lost.matches(":disabled");
        if (disabled) {
          wasDisabled = true;
          return;
        }
        if (!wasDisabled) return;
        const target =
          card.querySelector<HTMLElement>('[aria-invalid="true"]') ??
          (lost.isConnected ? lost : null);
        target?.focus();
        stop?.();
      };

      const observer = new MutationObserver(settle);
      observer.observe(card, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["disabled", "aria-invalid", "aria-describedby", "aria-disabled"],
      });
      const timer = window.setTimeout(() => stop?.(), REPAIR_WINDOW_MS);
      stop = () => {
        observer.disconnect();
        window.clearTimeout(timer);
        stop = null;
      };
      settle();
    };

    card.addEventListener("focusout", onFocusOut);
    return () => {
      card.removeEventListener("focusout", onFocusOut);
      stop?.();
    };
  }, [card]);

  return setCard;
}
