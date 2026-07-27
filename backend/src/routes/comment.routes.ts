import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { validate, validateQuery } from "../middleware/validate";
import { createCommentSchema, commentQuerySchema } from "../utils/comment.schemas";
import {
  createCommentHandler,
  listCommentsHandler,
  deleteCommentHandler,
} from "../controllers/comment.controller";

// mergeParams: true is required because this router is mounted at
// /api/posts/:postId/comments — without it, req.params.postId would be
// undefined inside this file's handlers.
export const commentRouter = Router({ mergeParams: true });

commentRouter.get("/", optionalAuth, validateQuery(commentQuerySchema), listCommentsHandler);
commentRouter.post("/", requireAuth, validate(createCommentSchema), createCommentHandler);

// Deleting a specific comment isn't scoped to a post in the URL — the
// comment ID alone is enough, and permission is checked in the service.
export const commentDeleteRouter = Router();
commentDeleteRouter.delete("/:commentId", requireAuth, deleteCommentHandler);
