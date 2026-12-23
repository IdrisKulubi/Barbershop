import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth"
import Credentials from "next-auth/providers/credentials"

import { attemptLogin } from "@/lib/auth/login"
import { clientAddress } from "@/lib/rate-limit"

/**
 * Auth.js v5: phone or username + password. Accounts are made by the admin; there is no sign-up.
 *
 * There is deliberately no /api/auth route. Login and logout go through server actions (lib/actions/account.ts), so
 * there is no public endpoint that could refresh an old session.
 *
 * The cookie only says "user X, session version N". Role, active status and version are read from the database on every
 * request (lib/auth/session.ts), so a reset or switch-off works at once.
 */

declare module "next-auth" {
  interface Session {
    user: { id: string; sessionVersion: number } & DefaultSession["user"]
  }
  interface User {
    sessionVersion?: number
  }
}

export class LoginRefused extends CredentialsSignin {
  constructor(reason: "invalid" | "expired" | "too_many") {
    super()
    this.code = reason
  }
}

const SESSION_SECONDS = 8 * 60 * 60

export const { auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: SESSION_SECONDS },
  pages: { signIn: "/login", error: "/login" },
  trustHost: true,
  // Refused logins are normal and already in the audit log; don't print a stack trace for each.
  logger: {
    error(error) {
      if (!(error instanceof CredentialsSignin)) console.error(error)
    },
  },
  providers: [
    Credentials({
      credentials: { identifier: {}, password: {} },
      async authorize(credentials, request) {
        const result = await attemptLogin({
          identifier: String(credentials.identifier ?? "").slice(0, 100),
          password: String(credentials.password ?? "").slice(0, 200),
          address: clientAddress(request.headers),
        })
        if (!result.ok) throw new LoginRefused(result.reason)
        return { id: result.user.id, sessionVersion: result.user.sessionVersion }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      // Only at login. Never on "update": an old session must not be able to catch up with a new version.
      if (user) return { sub: user.id, sessionVersion: user.sessionVersion }
      return token
    },
    session({ session, token }) {
      session.user.id = token.sub ?? ""
      session.user.sessionVersion = typeof token.sessionVersion === "number" ? token.sessionVersion : -1
      return session
    },
  },
})
