import type { Server } from "socket.io";

// Deliberately the ONLY file that holds the raw `io` instance. Services
// (friendship, comment, like) import emitToUser from here rather than
// reaching for `io` directly — this file has zero dependencies on any
// service, which keeps the import graph a clean tree instead of a cycle
// (services -> sockets -> services would break module loading order).

let io: Server | null = null;

export function setIo(instance: Server) {
  io = instance;
}

export function getIo(): Server {
  if (!io) {
    throw new Error("Socket.io server accessed before initialization");
  }
  return io;
}

// Sends an event to every socket belonging to a given user (all of their
// open tabs/devices at once), via the personal room joined on connection.
// No-ops silently if sockets haven't been initialized yet (e.g. certain
// test contexts) rather than throwing, since a missed real-time push is
// recoverable — the underlying DB write already happened.
export function emitToUser(userId: string, event: string, payload: unknown) {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}

// Broadcasts to every socket that has joined a given post's room (i.e.
// clients actively viewing that post's comment thread) — used for live
// comment/like updates that anyone watching should see, not just the
// post's author.
export function emitToPostRoom(postId: string, event: string, payload: unknown) {
  if (!io) return;
  io.to(`post:${postId}`).emit(event, payload);
}
