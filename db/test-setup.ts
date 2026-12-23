import { vi } from "vitest"

// Runs before any test file is imported, because the pool reads POSTGRESQL_URL on import.
// Not @next/env: it skips .env.local when NODE_ENV is "test".
if (!process.env.POSTGRESQL_URL) process.loadEnvFile(".env.local")

// Cheap hashes: these tests are about the rules, and full-strength ones starve the connections of CPU.
vi.mock("@/lib/auth/credentials", async (original) => ({ ...(await original<object>()), BCRYPT_COST: 4 }))
