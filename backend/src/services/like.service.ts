import { prisma } from "../config/prisma";
import { getPostById } from "./post.service";
import { emitToUser, emitToPostRoom } from "../sockets/emit";

export class LikeError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

// Prisma's known-request errors always carry a `code` property (e.g.
// "P2002" for a unique constraint violation). Checking structurally like
// this avoids depending on importing the Prisma error class directly.
function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: unknown }).code === "P2002"
  );
}

export async function likePost(userId: string, postId: string) {
  const post = await getPostById(userId, postId); // enforces visibility first

  try {
    await prisma.like.create({ data: { postId, userId } });
  } catch (err) {
    // Already liked: treat as success rather than an error — liking
    // something twice should be a no-op from the client's point of view.
    if (isUniqueConstraintError(err)) {
      return;
    }
    throw err;
  }

  if (post.authorId !== userId) {
    const notification = await prisma.notification.create({
      data: {
        recipientId: post.authorId,
        actorId: userId,
        type: "LIKE",
        data: { postId },
      },
      include: { actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });

    emitToUser(post.authorId, "notification:new", notification);
  }

  emitToPostRoom(postId, "like:new", { postId, userId });
}

export async function unlikePost(userId: string, postId: string) {
  await prisma.like.deleteMany({ where: { postId, userId } });
  emitToPostRoom(postId, "like:removed", { postId, userId });
}

export async function getLikers(viewerId: string | null, postId: string) {
  await getPostById(viewerId, postId); // enforces visibility first

  return prisma.like.findMany({
    where: { postId },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });
}
