const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_WINDOW = 3

async function consumeLimit(transaction, key, now) {
  const startedAt = new Date(now)
  const cutoff = new Date(now - WINDOW_MS)
  const result = await transaction.$queryRaw`
    INSERT INTO "PasswordResetThrottle" ("id", "count", "startedAt")
    VALUES (${key}, 1, ${startedAt})
    ON CONFLICT ("id") DO UPDATE
    SET "count" = CASE
          WHEN "PasswordResetThrottle"."startedAt" <= ${cutoff} THEN 1
          ELSE "PasswordResetThrottle"."count" + 1
        END,
        "startedAt" = CASE
          WHEN "PasswordResetThrottle"."startedAt" <= ${cutoff} THEN ${startedAt}
          ELSE "PasswordResetThrottle"."startedAt"
        END
    WHERE "PasswordResetThrottle"."startedAt" <= ${cutoff}
       OR "PasswordResetThrottle"."count" < ${MAX_ATTEMPTS_PER_WINDOW}
    RETURNING "count"
  `

  return result.length === 1
}

export async function canRequestPasswordReset(database, keys, now = Date.now()) {
  return database.$transaction(async (transaction) => {
    const cutoff = new Date(now - WINDOW_MS)
    await transaction.passwordResetThrottle.deleteMany({
      where: { startedAt: { lte: cutoff } },
    })

    for (const key of keys) {
      if (!(await consumeLimit(transaction, key, now))) return false
    }
    return true
  })
}
