import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createPasswordResetToken,
  hashPasswordResetToken,
  isValidPasswordResetToken,
} from './password-reset.js'
import { canRequestPasswordReset } from './password-reset-throttle.js'

function createThrottleDatabase() {
  const entries = new Map()
  return {
    entries,
    async $transaction(callback) {
      return callback({
        passwordResetThrottle: {
          async deleteMany({ where }) {
            for (const [key, entry] of entries) {
              if (entry.startedAt <= where.startedAt.lte.getTime()) entries.delete(key)
            }
          },
        },
        async $queryRaw(_strings, key, startedAt, cutoff) {
          const entry = entries.get(key)
          if (!entry || entry.startedAt <= cutoff.getTime()) {
            entries.set(key, { count: 1, startedAt: startedAt.getTime() })
            return [{ count: 1 }]
          }
          if (entry.count >= 3) return []
          entry.count += 1
          return [{ count: entry.count }]
        },
      })
    },
  }
}

test('password reset tokens are random, URL-safe, and hashed deterministically', () => {
  const first = createPasswordResetToken()
  const second = createPasswordResetToken()

  assert.equal(first.token.length, 43)
  assert.equal(isValidPasswordResetToken(first.token), true)
  assert.equal(first.tokenHash, hashPasswordResetToken(first.token))
  assert.notEqual(first.tokenHash, first.token)
  assert.notEqual(first.token, second.token)
})

test('password reset token validation rejects malformed values', () => {
  assert.equal(isValidPasswordResetToken(''), false)
  assert.equal(isValidPasswordResetToken('a'.repeat(42)), false)
  assert.equal(isValidPasswordResetToken('a'.repeat(42) + '!'), false)
})

test('password reset request limits are shared through persistent database counters', async () => {
  const database = createThrottleDatabase()
  const start = Date.now()

  for (let attempt = 0; attempt < 3; attempt += 1) {
    assert.equal(await canRequestPasswordReset(database, ['pair-a', 'ip-a'], start + attempt), true)
  }
  assert.equal(await canRequestPasswordReset(database, ['pair-a', 'ip-a'], start + 3), false)
  assert.equal(await canRequestPasswordReset(database, ['pair-b', 'ip-a'], start + 4), false)
  assert.equal(
    await canRequestPasswordReset(database, ['pair-a', 'ip-a'], start + 15 * 60 * 1000),
    true,
  )
})
