export interface PostAuthor {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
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
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}
