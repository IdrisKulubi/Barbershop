/**
 * Loads the services and the team from lib/content.ts into a migrated database.
 * Safe to run again: existing rows are left alone, so edits made by the admin are never overwritten.
 */
import { cwd } from "node:process"
import nextEnv from "@next/env"

import { barbers, services } from "@/lib/content"

nextEnv.loadEnvConfig(cwd())

async function main() {
  // Imported after the env is loaded: the pool reads POSTGRESQL_URL on import.
  const { default: db, pool } = await import("./drizzle")
  const { provider, service } = await import("./schema")
  try {
    const [addedServices, addedProviders] = await db.transaction(async (tx) => [
      await tx
        .insert(service)
        .values(
          services.map((s, i) => ({
            id: s.id,
            name: s.name,
            category: s.category,
            durationMin: s.durationMin,
            priceKsh: s.priceKsh ?? null,
            sortOrder: i,
          }))
        )
        .onConflictDoNothing()
        .returning({ id: service.id }),
      await tx
        .insert(provider)
        .values(barbers.map((b, i) => ({ slug: b.id, displayName: b.name, photo: b.image.src, sortOrder: i })))
        .onConflictDoNothing()
        .returning({ id: provider.id }),
    ])
    console.log(`Seed: added ${addedServices.length} services and ${addedProviders.length} providers.`)
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error("Seed failed:", error)
  process.exitCode = 1
})
