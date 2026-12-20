"use client"

import * as React from "react"
import { ArrowUpRightIcon, XIcon } from "lucide-react"

import { BookButton } from "@/components/booking/book-button"
import { Reveal } from "@/components/motion"
import { OpenStatus } from "@/components/site/open-status"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { nav } from "@/lib/content"

/**
 * Full-screen mobile menu. Loaded on demand from the header (next/dynamic): desktop never downloads the dialog,
 * focus-trap and scroll-lock code, and phones only fetch it when the menu button is touched.
 */
export function MobileMenu({
  open,
  onOpenChange,
  onClosed,
  onLinkClick,
  returnFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** After the close animation, once the scroll lock is released. */
  onClosed: () => void
  onLinkClick: (e: React.MouseEvent<HTMLAnchorElement>) => void
  returnFocus: React.RefObject<HTMLButtonElement | null>
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} onOpenChangeComplete={(o) => !o && onClosed()}>
      <SheetContent side="right" showCloseButton={false} finalFocus={returnFocus} className="data-[side=right]:w-full">
        <SheetHeader className="flex-row items-center justify-between">
          <SheetTitle className="type-eyebrow text-muted-foreground">Menu</SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon" aria-label="Close menu" />}>
            <XIcon />
          </SheetClose>
        </SheetHeader>

        <nav aria-label="Mobile" className="px-6">
          <Reveal as="ul" stagger immediate className="flex flex-col">
            {nav.map((link) => (
              <li key={link.href} className="border-b">
                <a
                  href={link.href}
                  onClick={onLinkClick}
                  className="type-headline flex min-h-16 items-center justify-between py-3"
                >
                  {link.label}
                  <ArrowUpRightIcon aria-hidden="true" className="size-6 text-muted-foreground" />
                </a>
              </li>
            ))}
          </Reveal>
        </nav>

        <SheetFooter className="gap-4">
          <OpenStatus className="type-caption text-muted-foreground" />
          <BookButton size="lg" className="w-full" onClick={() => onOpenChange(false)} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
