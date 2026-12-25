import { Client } from 'pg'
import { prisma } from './prisma.js'

const CHANNEL = 'ethiodev_chat_events'
const clientsByUserId = new Map()
let listenerClient
let listenerStart
let reconnectTimer

function sendJson(socket, value) {
  if (socket.readyState === 1) socket.send(JSON.stringify(value))
}

function removeClient(userId, socket) {
  const clients = clientsByUserId.get(userId)
  if (!clients) return
  clients.delete(socket)
  if (clients.size === 0) clientsByUserId.delete(userId)
}

function closeMatchingSockets(matches, reason) {
  let closedCount = 0
  for (const [userId, sockets] of clientsByUserId) {
    for (const socket of sockets) {
      if (!matches(socket)) continue
      socket.close(4401, reason)
      removeClient(userId, socket)
      closedCount += 1
    }
  }
  return closedCount
}

function dispatchNotification(notification) {
  let payload
  try {
    payload = JSON.parse(notification.payload)
  } catch {
    return
  }

  if (payload.closeSessionId) {
    closeMatchingSockets(
      (socket) => socket.sessionId === payload.closeSessionId,
      'Session ended',
    )
    return
  }

  if (payload.closeUserId) {
    closeMatchingSockets(
      (socket) => socket.user?.id === payload.closeUserId,
      'Sessions ended',
    )
    return
  }

  if (!Array.isArray(payload.userIds) || !payload.event) return
  for (const userId of new Set(payload.userIds)) {
    const clients = clientsByUserId.get(userId)
    if (!clients) continue
    for (const client of clients) sendJson(client, payload.event)
  }
}

function scheduleReconnect() {
  if (reconnectTimer || clientsByUserId.size === 0) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = undefined
    void ensureChatEventListener().catch(() => scheduleReconnect())
  }, 1000)
  reconnectTimer.unref?.()
}

async function connectListener() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
  if (!connectionString) throw new Error('Database connection is not configured')

  const client = new Client({ connectionString })
  client.on('notification', dispatchNotification)
  client.on('error', () => {
    if (listenerClient === client) listenerClient = undefined
    scheduleReconnect()
  })
  client.on('end', () => {
    if (listenerClient === client) listenerClient = undefined
    scheduleReconnect()
  })

  await client.connect()
  await client.query(`LISTEN ${CHANNEL}`)
  listenerClient = client
}

export async function ensureChatEventListener() {
  if (listenerClient) return
  if (listenerStart) return listenerStart

  listenerStart = connectListener().finally(() => {
    listenerStart = undefined
  })
  return listenerStart
}

export function addChatClient(userId, sessionId, socket) {
  socket.user = { id: userId }
  socket.sessionId = sessionId
  const clients = clientsByUserId.get(userId) ?? new Set()
  clients.add(socket)
  clientsByUserId.set(userId, clients)
  socket.once?.('close', () => removeClient(userId, socket))
  socket.once?.('error', () => removeClient(userId, socket))
  socket.addEventListener?.('close', () => removeClient(userId, socket), { once: true })
  socket.addEventListener?.('error', () => removeClient(userId, socket), { once: true })
}

export function removeChatClient(userId, socket) {
  removeClient(userId, socket)
}

async function publish(payload) {
  await prisma.$queryRaw`SELECT pg_notify(${CHANNEL}, ${JSON.stringify(payload)})`
}

export function broadcastToUsers(userIds, event) {
  return publish({ userIds: [...new Set(userIds)], event })
}

export function closeChatSocketsForSession(sessionId) {
  if (!sessionId) return Promise.resolve(0)
  const closedCount = closeMatchingSockets(
    (socket) => socket.sessionId === sessionId,
    'Session ended',
  )
  return publish({ closeSessionId: sessionId }).then(() => closedCount)
}

export function closeChatSocketsForUser(userId) {
  if (!userId) return Promise.resolve(0)
  const closedCount = closeMatchingSockets(
    (socket) => socket.user?.id === userId,
    'Sessions ended',
  )
  return publish({ closeUserId: userId }).then(() => closedCount)
}
