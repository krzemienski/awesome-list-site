import { useEffect, useRef } from "react";

/** How long content opened by a press may keep growing (a table's swipe hint). */
const SETTLE_MS = 1000;
const INPUTS = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

/**
 * For a button whose press opens content above it: the button is pushed off
 * screen with the keyboard focus still on it. While it has focus, each change
 * of `content` (open or closed, a row count) scrolls it back into view, and
 * again while that content settles, until the next input moves the page. Rows
 * can take seconds to load: a person who scrolled on meanwhile stays there.
 */
export function useKeepPressedInView(content: boolean | number) {
  const ref = useRef<HTMLButtonElement>(null);
  const movedOn = useRef(false);
  useEffect(() => {
    const onInput = () => { movedOn.current = true; };
    // A press on the button ends in a click, after its own pointer or key event.
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Node && ref.current?.contains(event.target)) movedOn.current = false;
    };
    for (const type of INPUTS) window.addEventListener(type, onInput, { capture: true, passive: true });
    window.addEventListener("click", onClick, true);
    return () => {
      for (const type of INPUTS) window.removeEventListener(type, onInput, { capture: true });
      window.removeEventListener("click", onClick, true);
    };
  }, []);
  useEffect(() => {
    const button = ref.current;
    if (movedOn.current || !button || button !== document.activeElement) return;
    const observer = new ResizeObserver(() => {
      if (!movedOn.current && button === document.activeElement) void button.scrollIntoView({ block: "nearest" });
    });
    // Observing also reports the size once, which does the first scroll.
    observer.observe(document.body);
    const stop = () => observer.disconnect();
    const timer = window.setTimeout(stop, SETTLE_MS);
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [content]);
  return ref;
}
