import { toFetchHandler } from 'srvx/node'
import app from './app.js'
import { handleNeonWebSocket } from './lib/chat-websocket.js'
import { prisma } from './lib/prisma.js'

const handleHttpRequest = toFetchHandler(app)

const neonFunction = {
  async fetch(request) {
    const requestUrl = new URL(request.url)
    if (
      request.method === 'POST' &&
      requestUrl.pathname === '/internal/cleanup-pending-registrations'
    ) {
      if (!request.headers.has('x-neon-trigger-invocation-id')) {
        return new Response('Unauthorized', { status: 401 })
      }

      try {
        const payload = await request.json()
        if (payload?.trigger?.type !== 'schedule') {
          return new Response('Invalid trigger', { status: 400 })
        }
        const result = await prisma.pendingRegistration.deleteMany({
          where: { expiresAt: { lte: new Date() } },
        })
        return Response.json({ deleted: result.count })
      } catch {
        return new Response('Cleanup failed', { status: 500 })
      }
    }

    if (request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      return handleNeonWebSocket(request)
    }

    return handleHttpRequest(request)
  },
}

export default neonFunction
