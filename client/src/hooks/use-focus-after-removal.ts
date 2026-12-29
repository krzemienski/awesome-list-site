import { useEffect, useRef } from "react";
import { focusElement, watchForMove } from "@/hooks/focus-handoff";

interface RemovalPlan {
  removedIds: number[];
  targetId: number | null;
  /** The decision's dialog is still open and will hand focus back when it closes. */
  fromDialog: boolean;
}

/**
 * Deciding on a row removes it, and with it the button that opened the dialog,
 * so the dialog has nowhere to return focus to. This hands focus to the same
 * control on the next row, else the previous one, else the list heading.
 *
 * `plan` takes the row order from when the decision was sent: the list can
 * refresh, without the row, before the answer arrives. The dialog may be gone by
 * then too (Cancel while the answer is on its way): focus then moves only if it
 * is lost with the row, and closing another dialog is none of its business.
 */
export function useFocusAfterRemoval(ids: number[], controlTestId: (id: number) => string, headingId: string) {
  const planRef = useRef<RemovalPlan | null>(null);
  const hasMovedRef = useRef<(() => boolean) | null>(null);
  const idsRef = useRef(ids);
  idsRef.current = ids; // the dialog can call restoreFocus after its last render

  const setPlan = (plan: RemovalPlan) => {
    planRef.current = plan;
    hasMovedRef.current = plan.fromDialog ? null : watchForMove();
  };

  const focusHeadingAfter = (removedIds: number[], fromDialog: boolean) => setPlan({ removedIds, targetId: null, fromDialog });

  const focusNeighbourAfter = (removedId: number, orderWhenSent: number[], fromDialog: boolean) => {
    const index = orderWhenSent.indexOf(removedId);
    const listed = (id: number) => id !== removedId && idsRef.current.includes(id);
    const targetId =
      orderWhenSent.slice(index + 1).find(listed) ??
      orderWhenSent.slice(0, Math.max(index, 0)).reverse().find(listed) ??
      null;
    setPlan({ removedIds: [removedId], targetId, fromDialog });
  };

  const focusTarget = ({ targetId }: RemovalPlan) => {
    const target = targetId === null
      ? document.getElementById(headingId)
      : document.querySelector<HTMLElement>(`[data-testid="${controlTestId(targetId)}"]`);
    // The decided row may still be above it: scrolling now would jump past the
    // place it takes once that row leaves.
    focusElement(target, { preventScroll: true });
    return target;
  };

  const rowsLeft = (plan: RemovalPlan) => plan.removedIds.some((id) => !idsRef.current.includes(id));

  /** For the dialog's onCloseAutoFocus. */
  const restoreFocus = (event: Event) => {
    const plan = planRef.current;
    if (!plan?.fromDialog) return;
    event.preventDefault();
    const target = focusTarget(plan);
    if (rowsLeft(plan)) {
      planRef.current = null;
      target?.scrollIntoView({ block: "nearest" });
      return;
    }
    hasMovedRef.current = watchForMove();
  };

  // The refresh that drops the row (or swaps in the empty view) usually lands
  // after the dialog closed; re-apply the planned focus if it was lost to <body>.
  useEffect(() => {
    const plan = planRef.current;
    // Until the dialog has closed, restoreFocus does this.
    if (!plan || !hasMovedRef.current || !rowsLeft(plan)) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected;
    const onTarget = plan.targetId !== null && active?.getAttribute("data-testid") === controlTestId(plan.targetId);
    const target = lost || onTarget ? focusTarget(plan) : null;
    // Someone who scrolled on in the meantime keeps their place.
    if (!hasMovedRef.current()) target?.scrollIntoView({ block: "nearest" });
    hasMovedRef.current = null;
    planRef.current = null;
  });

  return { focusNeighbourAfter, focusHeadingAfter, restoreFocus };
}
