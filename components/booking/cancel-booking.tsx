"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { cancelBooking } from "@/lib/actions/bookings"
import { bookedCopy as copy } from "@/lib/content"

export function CancelBooking({ token }: { token: string }) {
  const router = useRouter()
  const [failed, setFailed] = React.useState(false)
  const [pending, start] = React.useTransition()

  const cancel = () =>
    start(async () => {
      setFailed(false)
      const done = await cancelBooking(token).catch(() => false)
      if (done) router.refresh()
      else setFailed(true)
    })

  return (
    <div className="flex flex-col gap-3">
      {failed && (
        <Alert variant="destructive">
          <AlertDescription>{copy.cancelFailed}</AlertDescription>
        </Alert>
      )}
      <Dialog>
        <DialogTrigger disabled={pending} render={<Button variant="destructive" size="lg" />}>
          {pending && <Spinner data-icon="inline-start" />}
          {pending ? copy.cancelling : copy.cancel}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{copy.cancelTitle}</DialogTitle>
            <DialogDescription>{copy.cancelBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{copy.keep}</DialogClose>
            <DialogClose render={<Button variant="destructive" />} onClick={cancel}>
              {copy.cancel}
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
