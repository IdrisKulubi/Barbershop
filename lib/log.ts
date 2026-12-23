import "server-only"

/**
 * Logs what went wrong without what was typed. Drizzle's error messages include the query's values (names, phone
 * numbers), so only the database's own message and code are kept.
 */
export function logError(label: string, error: unknown) {
  let root = error
  while (root instanceof Error && root.cause instanceof Error) root = root.cause
  const code = root instanceof Error && "code" in root ? ` (${String(root.code)})` : ""
  const message = !(root instanceof Error) ? "unknown error" : root.message.startsWith("Failed query") ? "query failed" : root.message
  console.error(`${label}: ${message}${code}`)
}
