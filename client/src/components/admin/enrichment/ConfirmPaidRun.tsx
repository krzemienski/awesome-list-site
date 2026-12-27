import type { RefObject } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

/** A spending limit with cents, keeping smaller fractions: $0.50, $0.005. */
const limitUsd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 6 });

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  confirmLabel: string;
  /** The button that starts the run; it gets focus back however the dialog closes. */
  returnFocus: RefObject<HTMLButtonElement | null>;
  onConfirm: () => void;
  testId: string;
  /** What the run works on, completing "This starts a paid run on …". */
  scope: string;
  limit: number;
  note?: string;
}

/** Ask before starting a run that costs money. */
export function ConfirmPaidRun({ open, onOpenChange, title, confirmLabel, returnFocus, onConfirm, testId, scope, limit, note }: Props) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={event => { event.preventDefault(); returnFocus.current?.focus(); }}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            This starts a paid run on {scope}. It stops before it passes {limitUsd(limit)}.{note && ` ${note}`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid={`button-cancel-${testId}`}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} data-testid={`button-confirm-${testId}`}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
