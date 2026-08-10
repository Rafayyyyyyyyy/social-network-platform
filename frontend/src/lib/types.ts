export interface PostAuthor {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  // Only populated on endpoints that actually compute presence (friends
  // list) — optional everywhere else rather than a separate parallel type.
  isOnline?: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  content: string;
  mediaUrls: string[];
  visibility: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
  createdAt: string;
  updatedAt: string;
  author: PostAuthor;
  _count: { likes: number; comments: number };
  likedByMe: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: string;
  author: PostAuthor;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}
