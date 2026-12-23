import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/auth"

/**
 * A convenience, not the protection: sends signed-out people to the login page early.
 * Every staff page and action checks again in the database (lib/auth/session.ts).
 */
export async function proxy(request: NextRequest) {
  const session = await auth()
  if (session?.user?.id) return NextResponse.next()
  const login = new URL("/login", request.url)
  login.searchParams.set("next", request.nextUrl.pathname)
  return NextResponse.redirect(login)
}

// The public site never runs this, so it stays static and fast.
export const config = {
  matcher: ["/provider/:path*", "/admin/:path*", "/account/:path*", "/change-password"],
}
