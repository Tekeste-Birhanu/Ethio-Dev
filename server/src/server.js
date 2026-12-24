import express from "express";
import { createServer } from "node:http";
import authRouter from "./routes/auth.routes.js";
import profileRouter from "./routes/profile.routes.js";
import opportunityRouter from "./routes/opportunity.routes.js";
import chatRouter from "./routes/chat.routes.js";
import collabspaceRouter from "./routes/collabspace.routes.js";
import invitationRouter from "./routes/invitation.routes.js";
import { attachChatWebSocket } from "./lib/chat-websocket.js";
import { prisma } from "./lib/prisma.js";

const app = express();
app.set("trust proxy", 1);
const port = process.env.PORT ?? 3000;
const server = createServer(app);

app.use(express.json({ limit: "16kb" }));
app.use("/api/auth", authRouter);
app.use("/api/profiles", profileRouter);
app.use("/api/opportunities", opportunityRouter);
app.use("/api/chat", chatRouter);
app.use("/api/collabspaces", collabspaceRouter);
app.use("/api/invitations", invitationRouter);

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ status: "ok" });
  } catch {
    return res.status(503).json({ status: "unavailable" });
  }
});

attachChatWebSocket(server);

async function cleanupExpiredPendingRegistrations() {
  try {
    await prisma.pendingRegistration.deleteMany({
      where: { expiresAt: { lte: new Date() } },
    });
  } catch {
    console.error("Expired pending signups could not be cleaned up");
  }
}

server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
  void cleanupExpiredPendingRegistrations();
  const cleanupTimer = setInterval(
    cleanupExpiredPendingRegistrations,
    15 * 60 * 1000,
  );
  cleanupTimer.unref();
});
