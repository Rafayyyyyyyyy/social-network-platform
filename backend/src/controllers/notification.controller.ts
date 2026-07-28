import type { Request, Response } from "express";
import {
  listNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
} from "../services/notification.service";

export async function listNotificationsHandler(req: Request, res: Response) {
  try {
    const { cursor, limit } = req.query as unknown as { cursor?: string; limit: number };
    const result = await listNotifications(req.user!.id, { cursor, limit });
    return res.json(result);
  } catch (err) {
    console.error("List notifications error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function markAsReadHandler(req: Request, res: Response) {
  try {
    await markAsRead(req.user!.id, req.params.notificationId);
    return res.status(204).send();
  } catch (err) {
    console.error("Mark notification read error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function markAllAsReadHandler(req: Request, res: Response) {
  try {
    await markAllAsRead(req.user!.id);
    return res.status(204).send();
  } catch (err) {
    console.error("Mark all notifications read error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function getUnreadCountHandler(req: Request, res: Response) {
  try {
    const count = await getUnreadCount(req.user!.id);
    return res.json({ count });
  } catch (err) {
    console.error("Get unread count error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
