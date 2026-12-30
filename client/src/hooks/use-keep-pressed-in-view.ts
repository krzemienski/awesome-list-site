import { useEffect, useRef } from "react";

/**
 * For a button whose press opens content above it: the button is pushed off
 * screen with the keyboard focus still on it. While it has focus, each change
 * of `content` (open or closed, a row count) scrolls it back into view.
 */
export function useKeepPressedInView(content: boolean | number) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ref.current && ref.current === document.activeElement) {
      void ref.current.scrollIntoView({ block: "nearest" });
    }
  }, [content]);
  return ref;
}
