import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { validate, validateQuery } from "../middleware/validate";
import { createPostSchema, updatePostSchema, feedQuerySchema } from "../utils/post.schemas";
import {
  createPostHandler,
  getPostHandler,
  updatePostHandler,
  deletePostHandler,
  getFeedHandler,
  getUserPostsHandler,
} from "../controllers/post.controller";

export const postRouter = Router();

// Feed requires login (it's inherently "your" feed based on your friends).
postRouter.get("/feed", requireAuth, validateQuery(feedQuerySchema), getFeedHandler);

// A specific user's posts: public-by-default, more visible if you're a
// friend, same optionalAuth pattern as profile viewing.
postRouter.get("/by/:username", optionalAuth, validateQuery(feedQuerySchema), getUserPostsHandler);

postRouter.post("/", requireAuth, validate(createPostSchema), createPostHandler);
postRouter.get("/:postId", optionalAuth, getPostHandler);
postRouter.patch("/:postId", requireAuth, validate(updatePostSchema), updatePostHandler);
postRouter.delete("/:postId", requireAuth, deletePostHandler);
