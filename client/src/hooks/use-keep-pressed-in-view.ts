import { useEffect, useRef } from "react";

/** How long content opened by a press may keep growing (a table's swipe hint). */
const SETTLE_MS = 1000;

/**
 * For a button whose press opens content above it: the button is pushed off
 * screen with the keyboard focus still on it. While it has focus, each change
 * of `content` (open or closed, a row count) scrolls it back into view, and
 * again while that content settles, until the next input moves the page.
 */
export function useKeepPressedInView(content: boolean | number) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = ref.current;
    if (!button || button !== document.activeElement) return;
    const observer = new ResizeObserver(() => {
      if (button === document.activeElement) void button.scrollIntoView({ block: "nearest" });
    });
    // Observing also reports the size once, which does the first scroll.
    observer.observe(document.body);
    const stop = () => observer.disconnect();
    const timer = window.setTimeout(stop, SETTLE_MS);
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    for (const type of inputs) window.addEventListener(type, stop, { capture: true, passive: true });
    return () => {
      stop();
      window.clearTimeout(timer);
      for (const type of inputs) window.removeEventListener(type, stop, { capture: true });
    };
  }, [content]);
  return ref;
}
