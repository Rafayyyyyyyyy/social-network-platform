import { prisma } from "../config/prisma";
import { getPostById } from "./post.service";
import { emitToUser, emitToPostRoom } from "../sockets/emit";

export class CommentError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

const commentAuthorSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

export async function createComment(authorId: string, postId: string, content: string) {
  // Reuses the same visibility check posts already enforce — you can't
  // comment on something you're not allowed to see in the first place.
  const post = await getPostById(authorId, postId);

  const comment = await prisma.comment.create({
    data: { postId, authorId, content },
    include: { author: { select: commentAuthorSelect } },
  });

  if (post.authorId !== authorId) {
    const notification = await prisma.notification.create({
      data: {
        recipientId: post.authorId,
        actorId: authorId,
        type: "COMMENT",
        data: { postId, commentId: comment.id },
      },
      include: { actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });

    emitToUser(post.authorId, "notification:new", notification);
  }

  // Broadcast to everyone currently viewing this post's comment thread
  // (joined the `post:<id>` room), so the new comment appears live for
  // anyone watching, not just the post's author.
  emitToPostRoom(postId, "comment:new", comment);

  return comment;
}

export async function listComments(
  viewerId: string | null,
  postId: string,
  { cursor, limit }: { cursor?: string; limit: number }
) {
  // Confirms the post is visible to this viewer before returning any of
  // its comments — same reasoning as createComment above.
  await getPostById(viewerId, postId);

  const comments = await prisma.comment.findMany({
    where: { postId },
    orderBy: { createdAt: "asc" }, // oldest first reads naturally as a conversation thread
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    include: { author: { select: commentAuthorSelect } },
  });

  const hasMore = comments.length > limit;
  const items = hasMore ? comments.slice(0, limit) : comments;
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  return { items, nextCursor };
}

export async function deleteComment(userId: string, commentId: string) {
  const comment = await prisma.comment.findUnique({
    include: { post: true },
    where: { id: commentId },
  });

  if (!comment) {
    throw new CommentError("Comment not found", 404);
  }

  const isCommentAuthor = comment.authorId === userId;
  const isPostAuthor = comment.post.authorId === userId;

  if (!isCommentAuthor && !isPostAuthor) {
    throw new CommentError("You're not authorized to delete this comment", 403);
  }

  await prisma.comment.delete({ where: { id: commentId } });
}
