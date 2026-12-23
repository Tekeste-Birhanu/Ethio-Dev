import test from 'node:test'
import assert from 'node:assert/strict'
import { findSession } from './session.js'

function createDatabase(user) {
  let query
  return {
    session: {
      async findFirst(args) {
        query = args
        return user ? { id: 'session-hash', user } : null
      },
    },
    get query() {
      return query
    },
  }
}

test('session lookup rejects accounts whose email has not been verified', async () => {
  const database = createDatabase({
    id: 'member-1',
    name: 'Member',
    username: 'member',
    emailVerifiedAt: null,
    profileDetailsPromptPending: false,
  })

  assert.equal(await findSession('raw-session-id', database), null)
  assert.equal(database.query.select.user.select.emailVerifiedAt, true)
})

test('session lookup returns a verified account', async () => {
  const verifiedAt = new Date()
  const database = createDatabase({
    id: 'member-1',
    name: 'Member',
    username: 'member',
    emailVerifiedAt: verifiedAt,
    profileDetailsPromptPending: false,
  })

  const session = await findSession('raw-session-id', database)
  assert.equal(session.user.emailVerifiedAt, verifiedAt)
})
