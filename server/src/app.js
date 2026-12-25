import express from 'express'
import authRouter from './routes/auth.routes.js'
import profileRouter from './routes/profile.routes.js'
import opportunityRouter from './routes/opportunity.routes.js'
import chatRouter from './routes/chat.routes.js'
import collabspaceRouter from './routes/collabspace.routes.js'
import invitationRouter from './routes/invitation.routes.js'
import { prisma } from './lib/prisma.js'

const app = express()

app.set('trust proxy', 1)
app.use(express.json({ limit: '16kb' }))
app.use('/api/auth', authRouter)
app.use('/api/profiles', profileRouter)
app.use('/api/opportunities', opportunityRouter)
app.use('/api/chat', chatRouter)
app.use('/api/collabspaces', collabspaceRouter)
app.use('/api/invitations', invitationRouter)

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    return res.json({ status: 'ok' })
  } catch {
    return res.status(503).json({ status: 'unavailable' })
  }
})

export default app
