import { prisma } from "../config/prisma";
import { emitToUser } from "../sockets/emit";

export class FriendshipError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

// Looks for a friendship row in EITHER direction between two users.
// This is the helper that makes the "one row per pair" schema decision
// (see schema.prisma comments) actually work in practice.
async function findExistingFriendship(userAId: string, userBId: string) {
  return prisma.friendship.findFirst({
    where: {
      OR: [
        { requesterId: userAId, addresseeId: userBId },
        { requesterId: userBId, addresseeId: userAId },
      ],
    },
  });
}

export async function areFriends(userAId: string, userBId: string): Promise<boolean> {
  const friendship = await findExistingFriendship(userAId, userBId);
  return friendship?.status === "ACCEPTED";
}

export async function sendFriendRequest(requesterId: string, addresseeUsername: string) {
  const addressee = await prisma.user.findUnique({
    where: { username: addresseeUsername },
    include: { privacySettings: true },
  });

  if (!addressee) {
    throw new FriendshipError("User not found", 404);
  }

  if (addressee.id === requesterId) {
    throw new FriendshipError("You can't send a friend request to yourself", 400);
  }

  if (addressee.privacySettings && !addressee.privacySettings.allowFriendRequests) {
    throw new FriendshipError("This user isn't accepting friend requests", 403);
  }

  const existing = await findExistingFriendship(requesterId, addressee.id);
  if (existing) {
    if (existing.status === "ACCEPTED") {
      throw new FriendshipError("You're already friends with this user", 409);
    }
    if (existing.status === "PENDING") {
      throw new FriendshipError("A friend request is already pending between you two", 409);
    }
    if (existing.status === "BLOCKED") {
      throw new FriendshipError("Unable to send friend request", 403);
    }
    // DECLINED: allow a fresh request by reusing the row rather than
    // accumulating dead rows every time someone retries.
    return prisma.friendship.update({
      where: { id: existing.id },
      data: { requesterId, addresseeId: addressee.id, status: "PENDING" },
    });
  }

  const friendship = await prisma.friendship.create({
    data: { requesterId, addresseeId: addressee.id, status: "PENDING" },
  });

  const notification = await prisma.notification.create({
    data: {
      recipientId: addressee.id,
      actorId: requesterId,
      type: "FRIEND_REQUEST",
      data: { friendshipId: friendship.id },
    },
    include: { actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
  });

  emitToUser(addressee.id, "notification:new", notification);

  return friendship;
}

export async function respondToFriendRequest(
  userId: string,
  friendshipId: string,
  action: "ACCEPT" | "DECLINE"
) {
  const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } });

  if (!friendship) {
    throw new FriendshipError("Friend request not found", 404);
  }

  // Only the addressee can accept/decline — the requester waits.
  if (friendship.addresseeId !== userId) {
    throw new FriendshipError("You're not authorized to respond to this request", 403);
  }

  if (friendship.status !== "PENDING") {
    throw new FriendshipError("This friend request has already been resolved", 409);
  }

  const updated = await prisma.friendship.update({
    where: { id: friendshipId },
    data: { status: action === "ACCEPT" ? "ACCEPTED" : "DECLINED" },
  });

  if (action === "ACCEPT") {
    const notification = await prisma.notification.create({
      data: {
        recipientId: friendship.requesterId,
        actorId: userId,
        type: "FRIEND_ACCEPT",
        data: { friendshipId: friendship.id },
      },
      include: { actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });

    emitToUser(friendship.requesterId, "notification:new", notification);
  }

  return updated;
}

export async function unfriend(userId: string, otherUserId: string) {
  const friendship = await findExistingFriendship(userId, otherUserId);

  if (!friendship || friendship.status !== "ACCEPTED") {
    throw new FriendshipError("You're not friends with this user", 404);
  }

  await prisma.friendship.delete({ where: { id: friendship.id } });
}

export async function listFriends(userId: string) {
  const friendships = await prisma.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { addresseeId: userId }],
    },
    include: {
      requester: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      addressee: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });

  // Flatten to "the other person" regardless of which side of the row
  // the current user happens to be on.
  return friendships.map((f: (typeof friendships)[number]) =>
    f.requesterId === userId ? f.addressee : f.requester
  );
}

export async function listPendingRequests(userId: string) {
  const incoming = await prisma.friendship.findMany({
    where: { addresseeId: userId, status: "PENDING" },
    include: {
      requester: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });

  const outgoing = await prisma.friendship.findMany({
    where: { requesterId: userId, status: "PENDING" },
    include: {
      addressee: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });

  return { incoming, outgoing };
}
