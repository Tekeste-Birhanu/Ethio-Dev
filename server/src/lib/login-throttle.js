import { createHash } from 'node:crypto'
import { prisma } from './prisma.js'

const FAILURE_WINDOWS = [
  { attempts: 5, delayMs: 30 * 1000 },
  { attempts: 8, delayMs: 2 * 60 * 1000 },
  { attempts: 12, delayMs: 15 * 60 * 1000 },
]
const ENTRY_TTL_MS = 60 * 60 * 1000

function throttleKeys(identifier, ipAddress) {
  const normalizedIp = ipAddress || 'unknown'
  return [
    `pair:${JSON.stringify([normalizedIp, identifier])}`,
    `ip:${normalizedIp}`,
  ].map((value) => createHash('sha256').update(value).digest('hex'))
}

function getCooldown(failures) {
  let delayMs = 0
  for (const window of FAILURE_WINDOWS) {
    if (failures >= window.attempts) delayMs = window.delayMs
  }
  return delayMs
}

export async function getLoginRetryAfter(identifier, ipAddress, now = Date.now()) {
  const entries = await prisma.loginThrottle.findMany({
    where: { id: { in: throttleKeys(identifier, ipAddress) } },
    select: { failures: true, lastAttemptAt: true },
  })
  let retryAfterMs = 0

  for (const entry of entries) {
    if (now - entry.lastAttemptAt.getTime() >= ENTRY_TTL_MS) continue
    retryAfterMs = Math.max(
      retryAfterMs,
      entry.lastAttemptAt.getTime() + getCooldown(entry.failures) - now,
    )
  }

  return Math.max(0, Math.ceil(retryAfterMs / 1000))
}

export async function recordFailedLogin(identifier, ipAddress, now = Date.now()) {
  const startedAt = new Date(now)
  const cutoff = new Date(now - ENTRY_TTL_MS)
  const [pairKey, ipKey] = throttleKeys(identifier, ipAddress)

  await prisma.$transaction(async (transaction) => {
    await transaction.loginThrottle.deleteMany({
      where: { lastAttemptAt: { lte: cutoff } },
    })

    for (const key of [pairKey, ipKey]) {
      await transaction.$executeRaw`
        INSERT INTO "LoginThrottle" ("id", "failures", "lastAttemptAt")
        VALUES (${key}, 1, ${startedAt})
        ON CONFLICT ("id") DO UPDATE
        SET "failures" = CASE
              WHEN "LoginThrottle"."lastAttemptAt" <= ${cutoff} THEN 1
              ELSE "LoginThrottle"."failures" + 1
            END,
            "lastAttemptAt" = ${startedAt}
      `
    }
  })
}

export async function clearLoginFailures(identifier, ipAddress) {
  await prisma.loginThrottle.deleteMany({
    where: { id: { in: throttleKeys(identifier, ipAddress) } },
  })
}
