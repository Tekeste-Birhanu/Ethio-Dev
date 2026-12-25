import { WebSocketServer, WebSocket } from 'ws'
import { upgradeWebSocket } from '@neon/functions'
import { prisma } from './prisma.js'
import { findSession, readSessionId } from './session.js'
import {
  closeSocketAtSessionExpiry,
} from './session-sockets.js'
import {
  addChatClient,
  broadcastToUsers,
  closeChatSocketsForSession,
  closeChatSocketsForUser,
  ensureChatEventListener,
  removeChatClient,
} from './chat-events.js'

const CHAT_SOCKET_PATH = '/api/chat/socket'
const MAX_MESSAGE_LENGTH = 5000
const publicUserSelect = { id: true, name: true, username: true }

function sendJson(socket, value) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value))
}

function rejectUpgrade(socket, statusCode, statusText) {
  if (!socket.destroyed) {
    socket.write(`HTTP/1.1 ${statusCode} ${statusText}\r\nConnection: close\r\n\r\n`)
    socket.destroy()
  }
}

export function broadcastConversationEnded(conversationId, participantIds) {
  return broadcastToUsers(participantIds, { type: 'conversation.ended', conversationId })
}

export function broadcastPrivateMessageChanged(participantIds, event) {
  return broadcastToUsers(participantIds, event)
}

export function broadcastGroupMessage(memberIds, event) {
  return broadcastToUsers(memberIds, event)
}

export function closeSessionSockets(sessionId) {
  return closeChatSocketsForSession(sessionId)
}

export function closeUserSockets(userId) {
  return closeChatSocketsForUser(userId)
}

function validateMessageEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event) || event.type !== 'message.send') {
    return { error: 'Unsupported chat event.' }
  }
  const { conversationId, clientMessageId } = event
  const content = typeof event.content === 'string' ? event.content.trim() : ''
  if (typeof conversationId !== 'string' || conversationId.length < 1 || conversationId.length > 100) {
    return { error: 'Choose a valid conversation.' }
  }
  if (typeof clientMessageId !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(clientMessageId)) {
    return { error: 'A valid message ID is required.' }
  }
  if (!content) return { error: 'Write a message before sending.' }
  if (content.length > MAX_MESSAGE_LENGTH) {
    return { error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.` }
  }
  return { conversationId, clientMessageId, content }
}

async function persistPrivateMessage(userId, { conversationId, clientMessageId, content }) {
  return prisma.$transaction(async (transaction) => {
    const conversation = await transaction.conversation.findFirst({
      where: {
        id: conversationId,
        type: 'PRIVATE',
        endedAt: null,
        participants: { some: { userId } },
      },
      select: {
        participants: { select: { userId: true, mutedAt: true } },
      },
    })
    if (!conversation || conversation.participants.length !== 2) {
      return { error: { code: 'CONVERSATION_NOT_FOUND', message: 'This conversation is not available.' } }
    }
    const recipient = conversation.participants.find((participant) => participant.userId !== userId)
    if (!recipient) {
      return { error: { code: 'CONVERSATION_NOT_FOUND', message: 'This conversation is not available.' } }
    }

    const message = await transaction.message.upsert({
      where: { senderId_clientMessageId: { senderId: userId, clientMessageId } },
      update: {},
      create: { conversationId, senderId: userId, clientMessageId, content },
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        clientMessageId: true,
        content: true,
        createdAt: true,
        sender: { select: publicUserSelect },
      },
    })
    if (message.conversationId !== conversationId || message.content !== content) {
      return { error: { code: 'MESSAGE_ID_REUSED', message: 'This message could not be retried safely.' } }
    }

    if (!recipient.mutedAt) {
      await transaction.notification.upsert({
        where: { messageId: message.id },
        update: {},
        create: {
          recipientId: recipient.userId,
          type: 'PRIVATE_MESSAGE_RECEIVED',
          messageId: message.id,
        },
        select: { id: true },
      })
    }
    return { message, recipientId: recipient.userId }
  }, { isolationLevel: 'Serializable' })
}

async function persistGroupMessage(userId, { conversationId, clientMessageId, content }) {
  return prisma.$transaction(async (transaction) => {
    const conversation = await transaction.conversation.findFirst({
      where: {
        id: conversationId,
        type: 'COLLABSPACE',
        endedAt: null,
        workspace: {
          is: {
            memberships: { some: { userId, status: 'ACTIVE' } },
          },
        },
      },
      select: {
        workspace: {
          select: {
            memberships: {
              where: { status: 'ACTIVE' },
              select: { userId: true },
            },
          },
        },
      },
    })
    if (!conversation) {
      return { error: { code: 'CONVERSATION_NOT_FOUND', message: 'This conversation is not available.' } }
    }

    const message = await transaction.message.upsert({
      where: { senderId_clientMessageId: { senderId: userId, clientMessageId } },
      update: {},
      create: { conversationId, senderId: userId, clientMessageId, content },
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        clientMessageId: true,
        content: true,
        createdAt: true,
        sender: { select: publicUserSelect },
      },
    })
    if (message.conversationId !== conversationId || message.content !== content) {
      return { error: { code: 'MESSAGE_ID_REUSED', message: 'This message could not be retried safely.' } }
    }

    return {
      message,
      memberIds: conversation.workspace.memberships.map((membership) => membership.userId),
    }
  }, { isolationLevel: 'Serializable' })
}

async function persistConversationMessage(userId, payload) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: payload.conversationId },
    select: { type: true },
  })
  if (conversation?.type === 'COLLABSPACE') return persistGroupMessage(userId, payload)
  return persistPrivateMessage(userId, payload)
}

async function handleMessage(socket, rawData, isBinary) {
  let event
  try {
    if (isBinary) {
      return sendJson(socket, { type: 'error', code: 'UNSUPPORTED_DATA', message: 'Only text chat events are supported.' })
    }
    event = JSON.parse(rawData.toString())
  } catch {
    return sendJson(socket, { type: 'error', code: 'INVALID_EVENT', message: 'The chat event is not valid JSON.' })
  }

  const validated = validateMessageEvent(event)
  if (validated.error) {
    return sendJson(socket, {
      type: 'error',
      code: 'INVALID_MESSAGE',
      message: validated.error,
      clientMessageId: event?.clientMessageId,
    })
  }

  try {
    const session = await findSession(socket.sessionId)
    if (!session || session.user.id !== socket.user.id) {
      socket.close(4401, 'Session expired')
      return
    }
    const result = await persistConversationMessage(socket.user.id, validated)
    if (result.error) {
      return sendJson(socket, {
        type: 'error',
        ...result.error,
        clientMessageId: validated.clientMessageId,
      })
    }

    const isGroupMessage = Array.isArray(result.memberIds)
    const eventData = {
      type: isGroupMessage ? 'group.message.created' : 'message.created',
      message: result.message,
    }
    const recipients = result.memberIds ?? [socket.user.id, result.recipientId]
    const recipientEvents = [...new Set(recipients)].map((recipientId) => {
      const message = { ...result.message }
      if (recipientId !== result.message.senderId) delete message.clientMessageId
      return { userIds: [recipientId], event: { ...eventData, message } }
    })
    await Promise.all(recipientEvents.map(({ userIds, event: messageEvent }) =>
      broadcastToUsers(userIds, messageEvent)))
    sendJson(socket, {
      type: isGroupMessage ? 'group.message.ack' : 'message.ack',
      clientMessageId: validated.clientMessageId,
      message: result.message,
    })
  } catch (error) {
    const code = error?.code === 'P2034' ? 'MESSAGE_RETRY' : 'MESSAGE_SEND_FAILED'
    sendJson(socket, {
      type: 'error',
      code,
      message: code === 'MESSAGE_RETRY'
        ? 'The chat changed while sending. Retry this message.'
        : 'Could not send the message. Reconnect and check the conversation before retrying.',
      clientMessageId: validated.clientMessageId,
    })
  }
}

export function attachChatWebSocket(server) {
  const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 })
  const allowedOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'

  webSocketServer.on('connection', (client) => {
    client.isAlive = true
    client.on('pong', () => { client.isAlive = true })
  })

  const heartbeat = setInterval(() => {
    for (const client of webSocketServer.clients) {
      if (client.readyState !== WebSocket.OPEN) continue
      if (!client.isAlive) {
        client.terminate()
        continue
      }
      client.isAlive = false
      client.ping()
    }
  }, 30000)
  heartbeat.unref()
  webSocketServer.once('close', () => clearInterval(heartbeat))

  server.on('upgrade', async (request, socket, head) => {
    let pathname
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    } catch {
      return rejectUpgrade(socket, 400, 'Bad Request')
    }
    if (pathname !== CHAT_SOCKET_PATH) return rejectUpgrade(socket, 404, 'Not Found')
    if (request.headers.origin !== allowedOrigin) return rejectUpgrade(socket, 403, 'Forbidden')

    try {
      const sessionId = readSessionId(request)
      const session = await findSession(sessionId)
      if (!session) return rejectUpgrade(socket, 401, 'Unauthorized')
      await ensureChatEventListener()
      if (socket.destroyed) return

      webSocketServer.handleUpgrade(request, socket, head, (client) => {
        client.sessionId = sessionId
        client.user = session.user
        closeSocketAtSessionExpiry(client, session.expiresAt)
        addChatClient(session.user.id, sessionId, client)
        client.on('message', (data, isBinary) => { void handleMessage(client, data, isBinary) })
        sendJson(client, { type: 'connection.ready' })
      })
    } catch {
      rejectUpgrade(socket, 500, 'Internal Server Error')
    }
  })

  return webSocketServer
}

export async function handleNeonWebSocket(request) {
  let pathname
  try {
    pathname = new URL(request.url).pathname
  } catch {
    return new Response('Bad Request', { status: 400 })
  }
  if (pathname !== CHAT_SOCKET_PATH) return new Response('Not Found', { status: 404 })

  const allowedOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'
  if (request.headers.get('origin') !== allowedOrigin) {
    return new Response('Forbidden', { status: 403 })
  }

  const sessionId = readSessionId({ headers: { cookie: request.headers.get('cookie') } })
  const session = await findSession(sessionId)
  if (!session) return new Response('Unauthorized', { status: 401 })

  try {
    await ensureChatEventListener()
  } catch {
    return new Response('Chat is temporarily unavailable.', { status: 503 })
  }

  const { socket, response } = upgradeWebSocket(request)
  let heartbeat
  socket.addEventListener('open', () => {
    addChatClient(session.user.id, sessionId, socket)
    sendJson(socket, { type: 'connection.ready' })
    heartbeat = setInterval(() => {
      sendJson(socket, { type: 'connection.heartbeat' })
    }, 60_000)
    heartbeat.unref?.()
    socket.addEventListener('message', (event) => {
      void handleMessage(socket, event.data, typeof event.data !== 'string')
    })
    socket.addEventListener('close', () => {
      clearInterval(heartbeat)
      removeChatClient(session.user.id, socket)
    }, { once: true })
    closeSocketAtSessionExpiry(socket, session.expiresAt)
  }, { once: true })
  socket.addEventListener('error', () => {
    clearInterval(heartbeat)
    removeChatClient(session.user.id, socket)
  }, { once: true })
  return response
}
