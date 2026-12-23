"use client"

import * as React from "react"

import { BookingFlow } from "@/components/booking/booking-flow"
import type { BookingOptions } from "@/components/booking/booking-provider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Toaster } from "@/components/ui/sonner"
import { bookingCopy as copy, type Service } from "@/lib/content"
import type { TeamMember } from "@/lib/data/team"

type Props = {
  team: TeamMember[]
  services: Service[]
  open: boolean
  onOpenChange: (open: boolean) => void
  options: BookingOptions
  flowKey: number
  desktop: boolean
}

/** Dialog on md+, bottom Drawer on phones. Same flow inside. */
export function BookingDialog({ team, services, open, onOpenChange, options, flowKey, desktop }: Props) {
  // Opened from code, not a Trigger, so tell the popup where focus goes back to. (Falls back to the default.)
  const finalFocus = React.useCallback(() => {
    const el = options.opener
    return el && el.isConnected ? el : true
  }, [options.opener])
  const flow = <BookingFlow key={flowKey} team={team} services={services} options={options} onDone={() => onOpenChange(false)} />

  return (
    <>
      {desktop ? (
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent finalFocus={finalFocus} className="flex max-h-[90svh] flex-col gap-0 p-0 sm:max-w-lg">
            <DialogHeader className="px-6 pt-6">
              <DialogTitle className="type-title">{copy.title}</DialogTitle>
              <DialogDescription className="type-body">{copy.description}</DialogDescription>
            </DialogHeader>
            {flow}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent finalFocus={finalFocus}>
            <DrawerHeader className="text-left">
              <DrawerTitle className="type-title">{copy.title}</DrawerTitle>
              <DrawerDescription className="type-body">{copy.description}</DrawerDescription>
            </DrawerHeader>
            {flow}
          </DrawerContent>
        </Drawer>
      )}
      <Toaster position={desktop ? "bottom-right" : "top-center"} />
    </>
  )
}
