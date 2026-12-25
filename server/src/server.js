import { createServer } from 'node:http'
import app from './app.js'
import { attachChatWebSocket } from './lib/chat-websocket.js'
import { prisma } from './lib/prisma.js'

const port = process.env.PORT ?? 3000
const server = createServer(app)

attachChatWebSocket(server)

async function cleanupExpiredPendingRegistrations() {
  try {
    await prisma.pendingRegistration.deleteMany({
      where: { expiresAt: { lte: new Date() } },
    })
  } catch {
    console.error('Expired pending signups could not be cleaned up')
  }
}

server.listen(port, () => {
  console.log(`Server listening on port ${port}`)
  void cleanupExpiredPendingRegistrations()
  const cleanupTimer = setInterval(cleanupExpiredPendingRegistrations, 15 * 60 * 1000)
  cleanupTimer.unref()
})
