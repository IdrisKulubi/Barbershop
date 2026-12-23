"use client"

import { useLinkStatus } from "next/link"

import { Spinner } from "@/components/ui/spinner"

/**
 * Inside a <Link>: its icon turns into a spinner the moment it's tapped, until the page is ready.
 * Used instead of loading.tsx, which would send a 200 before requireRole() can answer with a real 403.
 */
export function PendingIcon({ className, children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useLinkStatus()
  return pending ? <Spinner className={className} /> : children
}
