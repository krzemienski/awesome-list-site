import { useEffect, useRef } from "react";

/**
 * For a button whose press opens content above it: the button is pushed off
 * screen with the keyboard focus still on it. While it has focus, each change
 * of `opened` scrolls it back into view.
 */
export function useKeepPressedInView(opened: boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ref.current && ref.current === document.activeElement) {
      void ref.current.scrollIntoView({ block: "nearest" });
    }
  }, [opened]);
  return ref;
}
