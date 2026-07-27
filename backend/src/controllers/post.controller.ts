import type { Request, Response } from "express";
import {
  createPost,
  getPostById,
  updatePost,
  deletePost,
  getFeed,
  getUserPosts,
  PostError,
} from "../services/post.service";

export async function createPostHandler(req: Request, res: Response) {
  try {
    const post = await createPost(req.user!.id, req.body);
    return res.status(201).json(post);
  } catch (err) {
    console.error("Create post error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function getPostHandler(req: Request, res: Response) {
  try {
    const viewerId = req.user?.id ?? null;
    const post = await getPostById(viewerId, req.params.postId);
    return res.json(post);
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Get post error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function updatePostHandler(req: Request, res: Response) {
  try {
    const post = await updatePost(req.user!.id, req.params.postId, req.body);
    return res.json(post);
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Update post error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function deletePostHandler(req: Request, res: Response) {
  try {
    await deletePost(req.user!.id, req.params.postId);
    return res.status(204).send();
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Delete post error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function getFeedHandler(req: Request, res: Response) {
  try {
    const { cursor, limit } = req.query as unknown as { cursor?: string; limit: number };
    const result = await getFeed(req.user!.id, { cursor, limit });
    return res.json(result);
  } catch (err) {
    console.error("Get feed error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function getUserPostsHandler(req: Request, res: Response) {
  try {
    const viewerId = req.user?.id ?? null;
    const { cursor, limit } = req.query as unknown as { cursor?: string; limit: number };
    const result = await getUserPosts(viewerId, req.params.username, { cursor, limit });
    return res.json(result);
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Get user posts error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
