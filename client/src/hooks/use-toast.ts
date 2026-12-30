import * as React from "react"

import type {
  ToastActionElement,
  ToastProps,
} from "@/components/ui/toast"

const TOAST_LIMIT = 1
const TOAST_REMOVE_DELAY = 1000000

type ToasterToast = ToastProps & {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
}

const actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
  SET_ASIDE: "SET_ASIDE",
  BRING_BACK: "BRING_BACK",
} as const

let count = 0

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER
  return count.toString()
}

type ActionType = typeof actionTypes

type Action =
  | {
      type: ActionType["ADD_TOAST"]
      toast: ToasterToast
    }
  | {
      type: ActionType["UPDATE_TOAST"]
      toast: Partial<ToasterToast>
    }
  | {
      type: ActionType["DISMISS_TOAST"]
      toastId?: ToasterToast["id"]
    }
  | {
      type: ActionType["REMOVE_TOAST"]
      toastId?: ToasterToast["id"]
    }
  | {
      type: ActionType["SET_ASIDE"] | ActionType["BRING_BACK"]
    }

interface State {
  toasts: ToasterToast[]
  /** Out of sight while a dialog is open; back when the last one closes. */
  aside: ToasterToast[]
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>()

const addToRemoveQueue = (toastId: string) => {
  if (toastTimeouts.has(toastId)) {
    return
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId)
    dispatch({
      type: "REMOVE_TOAST",
      toastId: toastId,
    })
  }, TOAST_REMOVE_DELAY)

  toastTimeouts.set(toastId, timeout)
}

export const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "ADD_TOAST":
      return {
        // A newer message replaces the older one, also one that waits behind a
        // dialog: its Undo could otherwise overwrite what was saved since.
        aside: [],
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      }

    case "UPDATE_TOAST":
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      }

    case "DISMISS_TOAST": {
      const { toastId } = action

      // ! Side effects ! - This could be extracted into a dismissToast() action,
      // but I'll keep it here for simplicity
      if (toastId) {
        addToRemoveQueue(toastId)
      } else {
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id)
        })
      }

      return {
        ...state,
        aside: state.aside.filter((t) => t.id !== toastId),
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                open: false,
              }
            : t
        ),
      }
    }
    case "REMOVE_TOAST":
      if (action.toastId === undefined) {
        return {
          ...state,
          toasts: [],
          aside: [],
        }
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      }
    case "SET_ASIDE": {
      const keep = state.toasts.filter((t) => t.action && t.open !== false)
      return {
        toasts: state.toasts.filter((t) => !keep.includes(t)),
        aside: [...state.aside, ...keep],
      }
    }
    case "BRING_BACK":
      return { toasts: [...state.aside, ...state.toasts].slice(0, TOAST_LIMIT), aside: [] }
  }
}

const listeners: Array<(state: State) => void> = []

let memoryState: State = { toasts: [], aside: [] }

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action)
  listeners.forEach((listener) => {
    listener(memoryState)
  })
}

// A toast with an action persists until dismissed (WCAG 2.2.1, enforced in
// Toaster), so the type rejects a duration next to an action (MB-04).
export type ToastOptions = Omit<ToasterToast, "id" | "action" | "duration"> &
  (
    | { action: ToastActionElement; duration?: never }
    | { action?: undefined; duration?: number }
  )

function toast({ ...props }: ToastOptions) {
  const id = genId()

  const update = (props: ToasterToast) =>
    dispatch({
      type: "UPDATE_TOAST",
      toast: { ...props, id },
    })
  const dismiss = () => dispatch({ type: "DISMISS_TOAST", toastId: id })

  dispatch({
    type: "ADD_TOAST",
    toast: {
      ...props,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss()
      },
    },
  })

  return {
    id: id,
    dismiss,
    update,
  }
}

let openDialogs = 0

/**
 * A toast that stays up would cover a dialog's buttons, and a modal makes it
 * click-through, so it could not be closed either. One with an action (Undo)
 * is set aside; a plain message is dismissed. Returns the release for when the
 * dialog leaves.
 */
function holdToasts() {
  openDialogs++
  dispatch({ type: "SET_ASIDE" })
  dispatch({ type: "DISMISS_TOAST" })
  return () => {
    if (--openDialogs === 0) dispatch({ type: "BRING_BACK" })
  }
}

function useToast() {
  const [state, setState] = React.useState<State>(memoryState)

  React.useEffect(() => {
    listeners.push(setState)
    // Catch up with anything sent before this effect ran.
    setState(memoryState)
    return () => {
      const index = listeners.indexOf(setState)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }, [])

  return {
    ...state,
    toast,
    dismiss: (toastId?: string) => dispatch({ type: "DISMISS_TOAST", toastId }),
  }
}

export { useToast, toast, holdToasts }
