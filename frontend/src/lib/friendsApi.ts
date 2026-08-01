import { api } from "./api";
import type { PostAuthor } from "./types";

export interface FriendRequest {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "BLOCKED";
  createdAt: string;
  requester?: PostAuthor;
  addressee?: PostAuthor;
}

export async function getFriends(): Promise<PostAuthor[]> {
  const { data } = await api.get<PostAuthor[]>("/friends");
  return data;
}

export async function getPendingRequests(): Promise<{
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}> {
  const { data } = await api.get("/friends/requests");
  return data;
}

export async function sendFriendRequest(username: string): Promise<FriendRequest> {
  const { data } = await api.post<FriendRequest>("/friends/requests", { username });
  return data;
}

export async function respondToFriendRequest(
  friendshipId: string,
  action: "ACCEPT" | "DECLINE"
): Promise<FriendRequest> {
  const { data } = await api.patch<FriendRequest>(`/friends/requests/${friendshipId}`, { action });
  return data;
}

export async function unfriend(userId: string): Promise<void> {
  await api.delete(`/friends/${userId}`);
}
