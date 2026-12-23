import { describe, expect, it } from "vitest"

import { afterLogin, parseLoginIdentifier, passwordProblem } from "./credentials"

describe("parseLoginIdentifier", () => {
  it("reads phone numbers in any usual form", () => {
    for (const input of ["0712 345 678", "+254712345678", "254712345678"]) {
      expect(parseLoginIdentifier(input)).toEqual({ kind: "phone", value: "+254712345678" })
    }
  })
  it("reads usernames, ignoring case and spaces", () => {
    expect(parseLoginIdentifier("  Amissa ")).toEqual({ kind: "username", value: "amissa" })
  })
  it("refuses anything else", () => {
    for (const input of ["", "  ", "ab", "12345", "a b c", "x' or 1=1 --", "a".repeat(40)]) {
      expect(parseLoginIdentifier(input)).toBeNull()
    }
  })
})

describe("passwordProblem", () => {
  it("accepts a reasonable password", () => {
    expect(passwordProblem("mango tree 42", "amissa")).toBeNull()
  })
  it("refuses weak ones", () => {
    for (const p of ["short1", "onlyletters", "1234567890", "password1", "AlphaKing2026", "amissa2026x", "é1".repeat(30)]) {
      expect(passwordProblem(p, "amissa"), p).not.toBeNull()
    }
  })
})

describe("afterLogin", () => {
  it("keeps people on their own pages", () => {
    expect(afterLogin("/provider/general", "provider")).toBe("/provider/general")
    expect(afterLogin("/account", "admin")).toBe("/account")
    expect(afterLogin(undefined, "admin")).toBe("/admin")
  })
  it("never leaves the site or opens another role's page", () => {
    for (const next of ["https://evil.test", "//evil.test", "/\\evil.test", "/admin", "/providerx", "/account?x=1", ["/account"]]) {
      expect(afterLogin(next, "provider"), String(next)).toBe("/provider")
    }
  })
})
