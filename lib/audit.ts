import "server-only"

import type { DbOrTx } from "@/db/drizzle"
import { auditLog } from "@/db/schema"

type AuditEntry = {
  userId?: string | null
  /** e.g. "login", "login_failed", "password_change" */
  action: string
  target?: { type: string; id: string }
  /** Never passwords, tokens or client details. */
  details?: Record<string, unknown>
}

/** Pass the transaction when the action is in one, so the log and the change are saved together. */
export async function audit(db: DbOrTx, { userId = null, action, target, details }: AuditEntry) {
  await db.insert(auditLog).values({ userId, action, targetType: target?.type, targetId: target?.id, details })
}
