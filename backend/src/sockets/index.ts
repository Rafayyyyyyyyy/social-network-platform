import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import type { Server as HttpServer } from "http";
import { env } from "../config/env";
import { redis, redisSub } from "../config/redis";
import { verifyAccessToken } from "../utils/jwt";
import { setIo } from "./emit";
import { markOnline, markOffline } from "../services/presence.service";

// The correct way to type socket.data in Socket.io v4 is via the fourth
// generic parameter on Server, not by augmenting the Socket interface
// directly (that conflicts with its own internal generic SocketData type).
interface SocketData {
  userId: string;
  username: string;
}

// Explicit event contracts rather than a loose Record<string, fn> map —
// this is what actually gives autocomplete/type-checking on both sides
// (server emit calls and, later, the frontend's socket client).
interface ClientToServerEvents {
  "post:join": (postId: string) => void;
  "post:leave": (postId: string) => void;
  "typing:start": (postId: string) => void;
  "typing:stop": (postId: string) => void;
}

interface ServerToClientEvents {
  "notification:new": (payload: unknown) => void;
  "presence:update": (payload: { userId: string; status: "online" | "offline" }) => void;
  "comment:new": (payload: unknown) => void;
  "like:new": (payload: unknown) => void;
  "like:removed": (payload: unknown) => void;
  "typing:start": (payload: { userId: string; username: string; postId: string }) => void;
  "typing:stop": (payload: { userId: string; postId: string }) => void;
}

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(
    httpServer,
    {
      cors: {
        origin: env.CLIENT_URL,
        credentials: true,
      },
    }
  );

  // Cross-instance broadcasting: without this adapter, io.emit()/io.to()
  // only reaches sockets connected to this exact process.
  io.adapter(createAdapter(redis, redisSub));

  // Auth runs once, during the handshake, before "connection" fires.
  // Rejecting bad tokens here means no unauthenticated socket ever
  // actually connects, rather than connecting and being checked later.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      return next(new Error("Authentication required"));
    }
    try {
      const payload = verifyAccessToken(token);
      socket.data = { userId: payload.sub, username: payload.username };
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const { userId, username } = socket.data;

    // Personal room: every "notify this specific user" call anywhere in
    // the app targets `user:<id>` and reaches every tab/device they have
    // open, without the caller needing to know socket IDs.
    socket.join(`user:${userId}`);

    markOnline(userId, socket.id).catch((err) =>
      console.error("Failed to mark user online:", err)
    );

    // Per-post rooms: clients join while viewing a post's comment thread,
    // enabling scoped typing indicators without broadcasting to everyone.
    socket.on("post:join", (postId: string) => {
      socket.join(`post:${postId}`);
    });

    socket.on("post:leave", (postId: string) => {
      socket.leave(`post:${postId}`);
    });

    socket.on("typing:start", (postId: string) => {
      socket.to(`post:${postId}`).emit("typing:start", { userId, username, postId });
    });

    socket.on("typing:stop", (postId: string) => {
      socket.to(`post:${postId}`).emit("typing:stop", { userId, postId });
    });

    socket.on("disconnect", () => {
      markOffline(userId, socket.id).catch((err) =>
        console.error("Failed to mark user offline:", err)
      );
    });
  });

  setIo(io);
  return io;
}
