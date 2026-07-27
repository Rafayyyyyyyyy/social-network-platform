import type { Request, Response } from "express";
import { likePost, unlikePost, getLikers } from "../services/like.service";
import { PostError } from "../services/post.service";

export async function likePostHandler(req: Request, res: Response) {
  try {
    await likePost(req.user!.id, req.params.postId);
    return res.status(204).send();
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Like post error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function unlikePostHandler(req: Request, res: Response) {
  try {
    await unlikePost(req.user!.id, req.params.postId);
    return res.status(204).send();
  } catch (err) {
    console.error("Unlike post error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function getLikersHandler(req: Request, res: Response) {
  try {
    const viewerId = req.user?.id ?? null;
    const likers = await getLikers(viewerId, req.params.postId);
    return res.json(likers);
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Get likers error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
