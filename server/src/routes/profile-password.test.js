import test from 'node:test'
import assert from 'node:assert/strict'
import { createPasswordUpdateHandler } from './profile.routes.js'

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('Google-only member can add a password through the authenticated settings route', async () => {
  const database = { user: {
    async findUnique() {
      return { passwordHash: null, googleSubject: 'google-subject-1' }
    },
  } }
  let savedPasswordHash = null
  database.user.updateMany = async ({ where, data }) => {
    assert.deepEqual(where, {
      id: 'member-1',
      passwordHash: null,
      googleSubject: { not: null },
    })
    savedPasswordHash = data.passwordHash
    return { count: 1 }
  }

  const response = createResponse()
  await createPasswordUpdateHandler(database)(
    {
      auth: { user: { id: 'member-1' } },
      body: { newPassword: 'long-enough-password', confirmPassword: 'long-enough-password' },
    },
    response,
  )

  assert.equal(response.statusCode, 200)
  assert.match(response.body.message, /Google or your email and password/)
  assert.equal(typeof savedPasswordHash, 'string')
  assert.notEqual(savedPasswordHash, 'long-enough-password')
})

test('password setup route rejects a mismatch without writing credentials', async () => {
  let updateCalled = false
  const database = {
    user: {
      async findUnique() {
        return { passwordHash: null, googleSubject: 'google-subject-1' }
      },
      async updateMany() {
        updateCalled = true
        return { count: 1 }
      },
    },
  }

  const response = createResponse()
  await createPasswordUpdateHandler(database)(
    {
      auth: { user: { id: 'member-1' } },
      body: { newPassword: 'long-enough-password', confirmPassword: 'different-password' },
    },
    response,
  )

  assert.equal(response.statusCode, 400)
  assert.equal(response.body.error.fields.confirmPassword, 'Passwords do not match.')
  assert.equal(updateCalled, false)
})
