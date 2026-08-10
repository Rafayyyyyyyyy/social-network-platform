import type { Request, Response } from "express";
import {
  sendFriendRequest,
  respondToFriendRequest,
  unfriend,
  listFriends,
  listPendingRequests,
  FriendshipError,
} from "../services/friendship.service";
import { isOnline } from "../services/presence.service";

export async function sendFriendRequestHandler(req: Request, res: Response) {
  try {
    const friendship = await sendFriendRequest(req.user!.id, req.body.username);
    return res.status(201).json(friendship);
  } catch (err) {
    if (err instanceof FriendshipError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Send friend request error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function respondToFriendRequestHandler(req: Request, res: Response) {
  try {
    const updated = await respondToFriendRequest(
      req.user!.id,
      req.params.friendshipId,
      req.body.action
    );
    return res.json(updated);
  } catch (err) {
    if (err instanceof FriendshipError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Respond to friend request error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function unfriendHandler(req: Request, res: Response) {
  try {
    await unfriend(req.user!.id, req.params.userId);
    return res.status(204).send();
  } catch (err) {
    if (err instanceof FriendshipError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Unfriend error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function listFriendsHandler(req: Request, res: Response) {
  try {
    const friends = await listFriends(req.user!.id);
    // Presence is attached here rather than in the service layer to avoid
    // a circular import (presence.service already imports listFriends from
    // friendship.service to know who to broadcast status changes to).
    const withPresence = await Promise.all(
      friends.map(async (f: (typeof friends)[number]) => ({ ...f, isOnline: await isOnline(f.id) }))
    );
    return res.json(withPresence);
  } catch (err) {
    console.error("List friends error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function listPendingRequestsHandler(req: Request, res: Response) {
  try {
    const pending = await listPendingRequests(req.user!.id);
    return res.json(pending);
  } catch (err) {
    console.error("List pending requests error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
