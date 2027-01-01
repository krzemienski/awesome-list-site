"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { focusElement, focusPageHeading, handoffFocusOnUnmount } from "@/hooks/focus-handoff"
import { holdToasts } from "@/hooks/use-toast"
import { historyMoves } from "@/lib/nav-history"

const Dialog = DialogPrimitive.Root

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:pointer-events-none",
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

type AutoFocusHandler = (event: Event) => void

/**
 * Radix returns focus only to a <DialogTrigger>. Controlled dialogs opened
 * from a plain button have no trigger, so focus fell to <body> on close
 * (WCAG 2.4.3). Remember what held focus when the dialog opened and restore
 * it, unless the consumer handled close focus itself. When the confirm
 * removed that control (a cancelled job's "Cancel" button, a deleted row's
 * action), fall back to the dialog it was opened from, else the page heading,
 * rather than <body> (C22-EN-24). When Back or Forward removed it, the list
 * keeps its restored scroll: the heading takes focus without scrolling, and on
 * another page useRouteFocus places focus.
 */
function useReturnFocus(
  onOpenAutoFocus?: AutoFocusHandler,
  onCloseAutoFocus?: AutoFocusHandler,
) {
  const returnTo = React.useRef<HTMLElement | null>(null)
  // A dialog opened from inside another dialog must keep focus in that one.
  const parentDialog = React.useRef<HTMLElement | null>(null)
  const openedAt = React.useRef({ moves: 0, path: "" })
  return {
    onOpenAutoFocus: (event: Event) => {
      openedAt.current = { moves: historyMoves(), path: window.location.pathname }
      const active = document.activeElement
      returnTo.current =
        active instanceof HTMLElement && active !== document.body ? active : null
      parentDialog.current =
        returnTo.current?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? null
      onOpenAutoFocus?.(event)
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event)
      const target = returnTo.current
      const parent = parentDialog.current
      returnTo.current = null
      parentDialog.current = null
      if (event.defaultPrevented || !target) return
      event.preventDefault()
      if (!target.isConnected && historyMoves() !== openedAt.current.moves) {
        if (window.location.pathname === openedAt.current.path) focusPageHeading({ preventScroll: true })
        return
      }
      // A parent that is itself closing (exit animation) is about to unmount.
      const liveParent = () =>
        parent?.isConnected && parent.getAttribute("data-state") !== "closed" ? parent : null
      const fallback = () => focusElement(liveParent()) || focusPageHeading()
      if (target.isConnected) target.focus({ preventScroll: true })
      // Gone, or no longer focusable (disabled while its request runs).
      if (document.activeElement !== target) {
        fallback()
        return
      }
      // The confirm may remove its own opener once the refetch lands (a
      // cancelled job's card), after focus has returned to it.
      handoffFocusOnUnmount(target, liveParent)
    },
  }
}

/** Render inside a modal's content: it mounts and unmounts with the dialog. */
function HoldToasts() {
  React.useEffect(holdToasts, [])
  return null
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, onOpenAutoFocus, onCloseAutoFocus, onFocus, ...props }, ref) => {
  const opening = React.useRef(false)
  const pressing = React.useRef(false)
  const returnFocus = useReturnFocus((event) => {
    opening.current = true
    onOpenAutoFocus?.(event)
  }, onCloseAutoFocus)
  return (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      {...returnFocus}
      // A press focuses the control in the same task. Scrolling then would move
      // it from under the pointer, and the click would be lost.
      onMouseDownCapture={() => {
        pressing.current = true
        setTimeout(() => { pressing.current = false }, 0)
      }}
      // Radix moves focus around the dialog without scrolling; in a long one
      // the control could end up below the visible part.
      onFocus={(event) => {
        onFocus?.(event)
        const box = event.currentTarget
        const justOpened = opening.current
        opening.current = false
        if (pressing.current || event.target === box || !box.contains(event.target)) return
        const seen = box.getBoundingClientRect(), at = event.target.getBoundingClientRect()
        if (at.bottom <= seen.bottom && at.top >= seen.top) return
        // A dialog opens at its top, even when its first control is far down.
        if (justOpened) box.focus({ preventScroll: true })
        else event.target.scrollIntoView({ block: "nearest" })
      }}
      className={cn(
        // R4-017/NB-018: `[&>*]:min-w-0` lets every direct grid child shrink
        // below its intrinsic content width so a single unbroken string cannot
        // force the dialog scrollWidth past the viewport (grid children default
        // to min-width:auto). Pairs with the inherited overflow-wrap:anywhere.
        "fixed left-[50%] top-[50%] z-50 grid w-[calc(100vw-2rem)] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 break-words min-w-0 [overflow-wrap:anywhere] [&>*]:min-w-0 max-h-[calc(100dvh-4rem)] overflow-y-auto rounded-[var(--radius)] border bg-popover p-6 shadow-[var(--shadow-lg)] duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] data-[state=closed]:pointer-events-none sm:w-full",
        className
      )}
      {...props}
    >
      <HoldToasts />
      {children}
      {/* 44x44 hit area centred on the same point the bare 16px icon sat at
          (right/top 24px), so the X does not move; the ring is inset because
          the content's overflow-y-auto would clip an outset ring at 2px. */}
      <DialogPrimitive.Close className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-ring disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
  )
})
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left min-w-0",
      className
    )}
    {...props}
  />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-0 sm:space-x-2",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight min-w-0 break-words [overflow-wrap:anywhere]",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground min-w-0 break-words [overflow-wrap:anywhere]", className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  useReturnFocus,
  HoldToasts,
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
