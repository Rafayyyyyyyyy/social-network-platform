import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { likePostHandler, unlikePostHandler, getLikersHandler } from "../controllers/like.controller";

export const likeRouter = Router({ mergeParams: true });

likeRouter.get("/", optionalAuth, getLikersHandler);
likeRouter.post("/", requireAuth, likePostHandler);
likeRouter.delete("/", requireAuth, unlikePostHandler);
