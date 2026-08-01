import { api } from "./api";
import type { PaginatedResponse, PostAuthor } from "./types";

export interface Notification {
  id: string;
  recipientId: string;
  actorId: string;
  type: "LIKE" | "COMMENT" | "FRIEND_REQUEST" | "FRIEND_ACCEPT" | "MENTION";
  data: Record<string, unknown>;
  read: boolean;
  createdAt: string;
  actor: PostAuthor;
}

export async function getNotifications(cursor?: string): Promise<PaginatedResponse<Notification>> {
  const { data } = await api.get<PaginatedResponse<Notification>>("/notifications", {
    params: cursor ? { cursor } : {},
  });
  return data;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await api.patch(`/notifications/${notificationId}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.patch("/notifications/read-all");
}

export async function getUnreadCount(): Promise<number> {
  const { data } = await api.get<{ count: number }>("/notifications/unread-count");
  return data.count;
}
