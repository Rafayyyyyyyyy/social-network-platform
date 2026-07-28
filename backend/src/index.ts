// Entrypoint: starts the actual HTTP server (Express + Socket.io share
// the same underlying server instance, since Socket.io needs to hook
// into HTTP upgrade requests to establish WebSocket connections).

import { createServer } from "http";
import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { redis, redisSub } from "./config/redis";
import { initSocketServer } from "./sockets";

const httpServer = createServer(app);

initSocketServer(httpServer);

const port = Number(env.PORT);

httpServer.listen(port, () => {
  console.log(`🚀 API + WebSocket server running on http://localhost:${port}`);
  console.log(`   Health check: http://localhost:${port}/health`);
});

// Graceful shutdown: close the Prisma and Redis connections cleanly
// instead of yanking them, which matters once this runs in a container
// that gets SIGTERM on redeploy.
async function shutdown() {
  console.log("Shutting down gracefully...");
  await prisma.$disconnect();
  redis.disconnect();
  redisSub.disconnect();
  httpServer.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
