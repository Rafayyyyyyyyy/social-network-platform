import { api } from "./api";
import type { Comment, PaginatedResponse } from "./types";

export async function getComments(postId: string, cursor?: string): Promise<PaginatedResponse<Comment>> {
  const { data } = await api.get<PaginatedResponse<Comment>>(`/posts/${postId}/comments`, {
    params: cursor ? { cursor } : {},
  });
  return data;
}

export async function createComment(postId: string, content: string): Promise<Comment> {
  const { data } = await api.post<Comment>(`/posts/${postId}/comments`, { content });
  return data;
}
