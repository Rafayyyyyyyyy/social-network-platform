import type { Request, Response } from "express";
import { createComment, listComments, deleteComment, CommentError } from "../services/comment.service";
import { PostError } from "../services/post.service";

export async function createCommentHandler(req: Request, res: Response) {
  try {
    const comment = await createComment(req.user!.id, req.params.postId, req.body.content);
    return res.status(201).json(comment);
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Create comment error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function listCommentsHandler(req: Request, res: Response) {
  try {
    const viewerId = req.user?.id ?? null;
    const { cursor, limit } = req.query as unknown as { cursor?: string; limit: number };
    const result = await listComments(viewerId, req.params.postId, { cursor, limit });
    return res.json(result);
  } catch (err) {
    if (err instanceof PostError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("List comments error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function deleteCommentHandler(req: Request, res: Response) {
  try {
    await deleteComment(req.user!.id, req.params.commentId);
    return res.status(204).send();
  } catch (err) {
    if (err instanceof CommentError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Delete comment error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
