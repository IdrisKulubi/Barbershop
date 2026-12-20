"use client"

import * as React from "react"
import dynamic from "next/dynamic"

export type BookingOptions = {
  serviceId?: string
  barberId?: string
  /** The button that opened the flow: focus goes back to it on close. */
  opener?: HTMLElement | null
}

type BookingContextValue = { open: (opts?: BookingOptions) => void }

const BookingContext = React.createContext<BookingContextValue | null>(null)

/** `null` outside a provider (e.g. /design-system): BookButton then falls back to its #services link. */
export function useBooking() {
  return React.useContext(BookingContext)
}

// The flow (Calendar, Drawer/Dialog, Toaster, sonner) is only downloaded the first time someone taps "Book".
const BookingDialog = dynamic(() => import("./booking-dialog").then((m) => m.BookingDialog), { ssr: false })

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<{ open: boolean; opts: BookingOptions; key: number; loaded: boolean }>({
    open: false,
    opts: {},
    key: 0,
    loaded: false,
  })

  const value = React.useMemo<BookingContextValue>(
    () => ({
      // A new key per open restarts the flow with the new preselection.
      open: (opts = {}) => setState((s) => ({ open: true, opts, key: s.key + 1, loaded: true })),
    }),
    []
  )

  const onOpenChange = React.useCallback((open: boolean) => setState((s) => ({ ...s, open })), [])

  return (
    <BookingContext.Provider value={value}>
      {children}
      {state.loaded && (
        <BookingDialog open={state.open} onOpenChange={onOpenChange} options={state.opts} flowKey={state.key} />
      )}
    </BookingContext.Provider>
  )
}
