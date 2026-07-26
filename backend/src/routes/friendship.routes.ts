import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  sendFriendRequestSchema,
  respondToFriendRequestSchema,
} from "../utils/friendship.schemas";
import {
  sendFriendRequestHandler,
  respondToFriendRequestHandler,
  unfriendHandler,
  listFriendsHandler,
  listPendingRequestsHandler,
} from "../controllers/friendship.controller";

export const friendshipRouter = Router();

friendshipRouter.use(requireAuth); // every route below requires login

friendshipRouter.get("/", listFriendsHandler);
friendshipRouter.get("/requests", listPendingRequestsHandler);
friendshipRouter.post("/requests", validate(sendFriendRequestSchema), sendFriendRequestHandler);
friendshipRouter.patch(
  "/requests/:friendshipId",
  validate(respondToFriendRequestSchema),
  respondToFriendRequestHandler
);
friendshipRouter.delete("/:userId", unfriendHandler);
