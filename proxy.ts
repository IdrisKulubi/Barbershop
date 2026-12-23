import { createHash, randomBytes } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/auth"
import { motionScript, themeScript } from "@/lib/boot-scripts"
import { strictPolicy } from "@/lib/security-headers"

const hashes = [motionScript, themeScript].map((s) => createHash("sha256").update(s).digest("base64"))
const NEEDS_LOGIN = /^\/(provider|admin|account|change-password)(\/|$)/

/**
 * Two jobs, for the staff pages and clients' booking pages only:
 * - Sends signed-out people to the login page early. A convenience, not the protection: every staff page and action
 *   checks again in the database (lib/auth/session.ts).
 * - Gives each page a fresh security policy, so a script that somehow got into a page can't run. Next.js reads the nonce
 *   from the request header and puts it on its own scripts.
 */
export async function proxy(request: NextRequest) {
  if (NEEDS_LOGIN.test(request.nextUrl.pathname) && !(await auth())?.user?.id) {
    const login = new URL("/login", request.url)
    login.searchParams.set("next", request.nextUrl.pathname)
    return NextResponse.redirect(login)
  }
  const policy = strictPolicy(randomBytes(16).toString("base64"), hashes)
  const headers = new Headers(request.headers)
  headers.set("Content-Security-Policy", policy)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set("Content-Security-Policy", policy)
  return response
}

// The public site never runs this, so it stays static and fast. Keep in step with STRICT_PATHS (tested).
export const config = {
  matcher: ["/login", "/provider/:path*", "/admin/:path*", "/account/:path*", "/change-password", "/booking/:path*"],
}
