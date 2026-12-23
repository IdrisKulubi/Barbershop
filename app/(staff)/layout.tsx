import type { Metadata } from "next"

// No auth check here on purpose: layouts don't re-run on navigation. Each page calls requireUser / requireRole itself.
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return children
}
