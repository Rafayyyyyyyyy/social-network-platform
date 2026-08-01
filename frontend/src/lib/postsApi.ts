import { api } from "./api";
import type { Post, PaginatedResponse } from "./types";

export async function getFeed(cursor?: string): Promise<PaginatedResponse<Post>> {
  const { data } = await api.get<PaginatedResponse<Post>>("/posts/feed", {
    params: cursor ? { cursor } : {},
  });
  return data;
}

export async function getUserPosts(username: string, cursor?: string): Promise<PaginatedResponse<Post>> {
  const { data } = await api.get<PaginatedResponse<Post>>(`/posts/by/${username}`, {
    params: cursor ? { cursor } : {},
  });
  return data;
}

export async function createPost(input: {
  content: string;
  visibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
}): Promise<Post> {
  const { data } = await api.post<Post>("/posts", input);
  return data;
}

export async function likePost(postId: string): Promise<void> {
  await api.post(`/posts/${postId}/like`);
}

export async function unlikePost(postId: string): Promise<void> {
  await api.delete(`/posts/${postId}/like`);
}
