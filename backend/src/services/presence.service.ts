import { redis } from "../config/redis";
import { prisma } from "../config/prisma";
import { listFriends } from "./friendship.service";
import { emitToUser } from "../sockets/emit";

// Key holds the SET of socket IDs currently open for a given user, across
// every server instance (since it's Redis, not process memory). A user
// with 2 browser tabs open has 2 entries here but is still "one online
// user" — we only broadcast a status change when the set transitions
// to/from empty, not on every individual socket connect/disconnect.
const presenceKey = (userId: string) => `presence:sockets:${userId}`;

export async function markOnline(userId: string, socketId: string) {
  const key = presenceKey(userId);
  const countBefore = await redis.scard(key);
  await redis.sadd(key, socketId);

  if (countBefore === 0) {
    await broadcastPresenceToFriends(userId, "online");
  }
}

export async function markOffline(userId: string, socketId: string) {
  const key = presenceKey(userId);
  await redis.srem(key, socketId);
  const countAfter = await redis.scard(key);

  if (countAfter === 0) {
    await broadcastPresenceToFriends(userId, "offline");
  }
}

export async function isOnline(userId: string): Promise<boolean> {
  const count = await redis.scard(presenceKey(userId));
  return count > 0;
}

async function broadcastPresenceToFriends(userId: string, status: "online" | "offline") {
  // Respect the privacy setting — someone who's turned off online-status
  // sharing shouldn't leak presence just because they opened the app.
  const settings = await prisma.privacySettings.findUnique({ where: { userId } });
  if (settings && !settings.showOnlineStatus) return;

  const friends = await listFriends(userId);
  for (const friend of friends) {
    emitToUser(friend.id, "presence:update", { userId, status });
  }
}
