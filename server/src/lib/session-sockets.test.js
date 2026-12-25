import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import {
  closeSessionSockets,
  closeSocketAtSessionExpiry,
  closeUserSockets,
} from './session-sockets.js'

function createSocket(userId, sessionId) {
  const socket = new EventEmitter()
  socket.user = { id: userId }
  socket.sessionId = sessionId
  socket.closed = null
  socket.close = (code, reason) => {
    socket.closed = { code, reason }
    socket.emit('close')
  }
  return socket
}

test('session revocation closes only sockets using that session', () => {
  const current = createSocket('member-1', 'session-current')
  const otherSession = createSocket('member-1', 'session-other')
  const anotherMember = createSocket('member-2', 'session-current')
  const registry = new Map([
    ['member-1', new Set([current, otherSession])],
    ['member-2', new Set([anotherMember])],
  ])

  assert.equal(closeSessionSockets(registry, 'session-current'), 2)
  assert.deepEqual(current.closed, { code: 4401, reason: 'Session ended' })
  assert.equal(otherSession.closed, null)
  assert.deepEqual(anotherMember.closed, { code: 4401, reason: 'Session ended' })
})

test('user-wide session revocation closes every socket for that member', () => {
  const firstSession = createSocket('member-1', 'session-one')
  const secondSession = createSocket('member-1', 'session-two')
  const anotherMember = createSocket('member-2', 'session-three')
  const registry = new Map([
    ['member-1', new Set([firstSession, secondSession])],
    ['member-2', new Set([anotherMember])],
  ])

  assert.equal(closeUserSockets(registry, 'member-1'), 2)
  assert.deepEqual(firstSession.closed, { code: 4401, reason: 'Sessions ended' })
  assert.deepEqual(secondSession.closed, { code: 4401, reason: 'Sessions ended' })
  assert.equal(anotherMember.closed, null)
})

test('session expiry closes a socket even when the client sends no more events', async () => {
  const socket = createSocket('member-1', 'session-expiring')
  const timer = closeSocketAtSessionExpiry(socket, new Date(Date.now() + 5))

  await new Promise((resolve) => setTimeout(resolve, 20))

  assert.deepEqual(socket.closed, { code: 4401, reason: 'Session expired' })
  assert.equal(timer.hasRef(), false)
})
