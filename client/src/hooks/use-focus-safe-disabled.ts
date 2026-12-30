import * as React from "react";

type FocusSafeProps = Pick<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "disabled" | "aria-disabled" | "onFocus" | "onBlur" | "onClick"
> & { "data-focus-held"?: "" };

/**
 * A focused button that becomes natively `disabled` (a confirm, Retry or
 * submit that disables itself while its own request runs) drops keyboard
 * focus to <body>, and nothing brings it back when the request fails.
 * While the button holds focus it is rendered `aria-disabled` and swallows
 * activation instead, so focus stays on it; once focus leaves, it is
 * natively disabled again, so the tab order of idle disabled buttons is
 * unchanged. `data-focus-held` lets styles treat that state as disabled
 * (`.btn:hover` and pointer events otherwise key off `:disabled`).
 */
export function useFocusSafeDisabled({
  disabled,
  "aria-disabled": ariaDisabled,
  onFocus,
  onBlur,
  onClick,
}: Pick<FocusSafeProps, "disabled" | "aria-disabled" | "onFocus" | "onBlur" | "onClick">): FocusSafeProps {
  const [focused, setFocused] = React.useState(false);
  const element = React.useRef<HTMLButtonElement | null>(null);
  // A focused node removed from the DOM fires no blur, so ask the document once
  // the button is enabled again. A button that kept focus gets no new focus
  // event: clearing the flag here would drop focus on its second press.
  React.useEffect(() => {
    if (!disabled) setFocused(element.current !== null && element.current === document.activeElement);
  }, [disabled]);
  const holdFocus = Boolean(disabled) && focused;
  return {
    disabled: disabled && !holdFocus,
    "aria-disabled": holdFocus ? true : ariaDisabled,
    "data-focus-held": holdFocus ? "" : undefined,
    onFocus: (event) => {
      element.current = event.currentTarget;
      setFocused(true);
      onFocus?.(event);
    },
    onBlur: (event) => {
      setFocused(false);
      onBlur?.(event);
    },
    onClick: (event) => {
      if (holdFocus) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    },
  };
}
