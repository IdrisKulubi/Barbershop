/**
 * `pnpm db:owner`: creates the owner's admin login, or gives an existing one a new password (the way back in if the
 * owner forgets it, since nobody above them can reset it). Asks in the terminal; the password is never shown,
 * stored in a file or passed on the command line.
 */
import { cwd, stdin, stdout } from "node:process"
import { createInterface } from "node:readline"
import nextEnv from "@next/env"
import bcrypt from "bcryptjs"
import { eq, sql } from "drizzle-orm"

import { BCRYPT_COST, passwordProblem, USERNAME_RE } from "@/lib/auth/credentials"
import { normalizeKenyanPhone } from "@/lib/booking"

nextEnv.loadEnvConfig(cwd())

function prompter() {
  let hidden = false
  const rl = createInterface({ input: stdin, output: stdout, terminal: true })
  // readline echoes every key through this method; while a password is typed, print nothing.
  const internals = rl as unknown as { _writeToOutput: (s: string) => void }
  const write = internals._writeToOutput.bind(rl)
  internals._writeToOutput = (s) => {
    if (!hidden) write(s)
  }
  rl.on("SIGINT", () => {
    stdout.write("\nCancelled. Nothing was changed.\n")
    process.exit(1)
  })
  const ask = (question: string, secret = false) =>
    new Promise<string>((resolve) => {
      if (secret) stdout.write(question)
      hidden = secret
      rl.question(secret ? "" : question, (answer) => {
        if (secret) stdout.write("\n")
        hidden = false
        resolve(answer)
      })
    })
  /** Asks again until `check` returns a value instead of a problem (a string). */
  async function until<T>(question: string, check: (answer: string) => { value: T } | string) {
    for (;;) {
      const result = check((await ask(question)).trim())
      if (typeof result !== "string") return result.value
      console.log(`  ${result}`)
    }
  }
  async function newPassword(username: string) {
    for (;;) {
      const first = await ask("Password (hidden while you type): ", true)
      const problem = passwordProblem(first, username)
      if (problem) console.log(`  ${problem}`)
      else if (first !== (await ask("Same password again: ", true))) console.log("  They don't match. Try again.")
      else return first
    }
  }
  return { until, newPassword, close: () => rl.close() }
}

async function main() {
  if (!stdin.isTTY) throw new Error("Run this yourself in a terminal: it needs you to type.")
  const { default: db, pool } = await import("./drizzle")
  const { appUser, auditLog } = await import("./schema")
  const prompt = prompter()
  try {
    const admins = await db.select().from(appUser).where(eq(appUser.role, "admin")).orderBy(appUser.createdAt)

    if (admins.length) {
      console.log(`Admin accounts: ${admins.map((a) => a.username).join(", ")}`)
      const admin = await prompt.until("Username to give a new password (Ctrl+C to cancel): ", (a) => {
        const found = admins.find((x) => x.username === a.toLowerCase())
        return found ? { value: found } : "That isn't one of the accounts above."
      })
      const passwordHash = await bcrypt.hash(await prompt.newPassword(admin.username), BCRYPT_COST)
      await db.transaction(async (tx) => {
        await tx
          .update(appUser)
          .set({
            passwordHash,
            isActive: true,
            mustChangePassword: false,
            temporaryPasswordExpiresAt: null,
            failedLoginCount: 0,
            lockedUntil: null,
            sessionVersion: sql`${appUser.sessionVersion} + 1`,
            updatedAt: sql`now()`,
          })
          .where(eq(appUser.id, admin.id))
        await tx.insert(auditLog).values({ action: "password_reset", targetType: "user", targetId: admin.id, details: { by: "db:owner" } })
      })
      console.log(`Done. "${admin.username}" has a new password and was logged out everywhere.`)
      return
    }

    console.log("This creates the owner's admin login.")
    const fullName = await prompt.until("Owner's name: ", (a) =>
      a.length >= 2 && a.length <= 80 ? { value: a } : "Enter their name."
    )
    const username = await prompt.until("Username (small letters, e.g. alpha): ", (a) =>
      USERNAME_RE.test(a.toLowerCase())
        ? { value: a.toLowerCase() }
        : "Use 3 to 32 letters or numbers, starting with a letter, no spaces."
    )
    const phone = await prompt.until("Phone number (they can log in with it too): ", (a) => {
      const e164 = normalizeKenyanPhone(a)
      return e164 ? { value: e164 } : "Enter a Kenyan mobile number, like 0712 345 678."
    })
    const passwordHash = await bcrypt.hash(await prompt.newPassword(username), BCRYPT_COST)
    await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(appUser)
        .values({ username, fullName, phone, passwordHash, role: "admin", mustChangePassword: false })
        .returning({ id: appUser.id })
      await tx.insert(auditLog).values({ action: "user_create", targetType: "user", targetId: user.id, details: { role: "admin", by: "db:owner" } })
    })
    console.log(`Done. Log in at /login as "${username}" or with the phone number.`)
  } finally {
    prompt.close()
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
