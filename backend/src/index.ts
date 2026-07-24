// Entrypoint: starts the actual HTTP server (Express + Socket.io share
// the same underlying server instance, since Socket.io needs to hook
// into HTTP upgrade requests to establish WebSocket connections).

import { createServer } from "http";
import { Server } from "socket.io";
import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";

const httpServer = createServer(app);

// Socket.io setup is minimal for now — full auth handshake and event
// handlers land in Phase 3. This just proves the real-time layer boots
// alongside the REST API without conflicting.
export const io = new Server(httpServer, {
  cors: {
    origin: env.CLIENT_URL,
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

const port = Number(env.PORT);

httpServer.listen(port, () => {
  console.log(`🚀 API + WebSocket server running on http://localhost:${port}`);
  console.log(`   Health check: http://localhost:${port}/health`);
});

// Graceful shutdown: close the Prisma connection pool cleanly instead of
// yanking it, which matters once this runs in a container that gets
// SIGTERM on redeploy.
async function shutdown() {
  console.log("Shutting down gracefully...");
  await prisma.$disconnect();
  httpServer.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
