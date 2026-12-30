import { useEffect, useRef } from "react";

// Charts and tables above the button take their final height some frames later.
const FOLLOW_LAYOUT_MS = 1000;
const USER_INPUT = ["keydown", "pointerdown", "wheel", "touchstart"] as const;

/**
 * For a button whose press opens content above it: the button is pushed off
 * screen with the keyboard focus still on it. While it has focus, each change
 * of `content` (open or closed, a row count) scrolls it back into view, and
 * again while that content settles, until the next input.
 */
export function useKeepPressedInView(content: boolean | number) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = ref.current;
    if (!button || button !== document.activeElement) return;
    const keep = () => {
      if (button === document.activeElement) void button.scrollIntoView({ block: "nearest" });
    };
    keep();
    const observer = new ResizeObserver(keep);
    observer.observe(document.body);
    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      for (const type of USER_INPUT) window.removeEventListener(type, stop, true);
    };
    const timer = window.setTimeout(stop, FOLLOW_LAYOUT_MS);
    for (const type of USER_INPUT) window.addEventListener(type, stop, { capture: true, passive: true });
    return stop;
  }, [content]);
  return ref;
}
