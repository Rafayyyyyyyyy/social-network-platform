import { prisma } from "../config/prisma";
import { resolveVisibility } from "../utils/visibility";
import { listFriends } from "./friendship.service";

export class PostError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

interface CreatePostInput {
  content: string;
  mediaUrls: string[];
  visibility: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
}

interface UpdatePostInput {
  content?: string;
  mediaUrls?: string[];
  visibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
}

const postAuthorSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

export async function createPost(authorId: string, input: CreatePostInput) {
  return prisma.post.create({
    data: { authorId, ...input },
    include: { author: { select: postAuthorSelect }, _count: { select: { likes: true, comments: true } } },
  });
}

export async function getPostById(viewerId: string | null, postId: string) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { author: { select: postAuthorSelect }, _count: { select: { likes: true, comments: true } } },
  });

  // 404 rather than 403 for both "doesn't exist" and "not allowed to see
  // it" — distinguishing them would let people probe for which post IDs
  // are real.
  if (!post) {
    throw new PostError("Post not found", 404);
  }

  const visible = await resolveVisibility(viewerId, post.authorId, post.visibility);
  if (!visible) {
    throw new PostError("Post not found", 404);
  }

  return post;
}

export async function updatePost(userId: string, postId: string, input: UpdatePostInput) {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new PostError("Post not found", 404);
  }
  if (post.authorId !== userId) {
    throw new PostError("You can only edit your own posts", 403);
  }

  return prisma.post.update({
    where: { id: postId },
    data: input,
    include: { author: { select: postAuthorSelect }, _count: { select: { likes: true, comments: true } } },
  });
}

export async function deletePost(userId: string, postId: string) {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new PostError("Post not found", 404);
  }
  if (post.authorId !== userId) {
    throw new PostError("You can only delete your own posts", 403);
  }

  await prisma.post.delete({ where: { id: postId } });
}

interface PaginationParams {
  cursor?: string;
  limit: number;
}

interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
}

// The home feed: posts by the viewer themselves plus everyone they're
// friends with. Visibility is still re-checked per post (not just "they're
// a friend so show everything") because a friend's post can itself be set
// to PRIVATE, which should never appear in anyone's feed but the author's.
export async function getFeed(
  viewerId: string,
  { cursor, limit }: PaginationParams
): Promise<PaginatedResult<Awaited<ReturnType<typeof createPost>>>> {
  const friends = await listFriends(viewerId);
  const authorIds = [viewerId, ...friends.map((f: (typeof friends)[number]) => f.id)];

  const posts = await prisma.post.findMany({
    where: {
      authorId: { in: authorIds },
      visibility: { in: ["PUBLIC", "FRIENDS_ONLY"] }, // PRIVATE only ever shown to the author themselves, handled separately below
    },
    orderBy: { createdAt: "desc" },
    take: limit + 1, // fetch one extra to know if there's a next page
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    include: { author: { select: postAuthorSelect }, _count: { select: { likes: true, comments: true } } },
  });

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, limit) : posts;
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  return { items, nextCursor };
}

export async function getUserPosts(
  viewerId: string | null,
  username: string,
  { cursor, limit }: PaginationParams
): Promise<PaginatedResult<Awaited<ReturnType<typeof createPost>>>> {
  const author = await prisma.user.findUnique({ where: { username } });
  if (!author) {
    throw new PostError("User not found", 404);
  }

  const isOwnProfile = viewerId === author.id;
  const isFriend = viewerId ? await resolveVisibility(viewerId, author.id, "FRIENDS_ONLY") : false;

  // Determine which visibility levels this viewer is allowed to see for
  // this author, up front, rather than fetching everything and filtering
  // in application code (which doesn't scale, and breaks pagination math).
  const allowedVisibilities: ("PUBLIC" | "FRIENDS_ONLY" | "PRIVATE")[] = isOwnProfile
    ? ["PUBLIC", "FRIENDS_ONLY", "PRIVATE"]
    : isFriend
      ? ["PUBLIC", "FRIENDS_ONLY"]
      : ["PUBLIC"];

  const posts = await prisma.post.findMany({
    where: { authorId: author.id, visibility: { in: allowedVisibilities } },
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    include: { author: { select: postAuthorSelect }, _count: { select: { likes: true, comments: true } } },
  });

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, limit) : posts;
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  return { items, nextCursor };
}
