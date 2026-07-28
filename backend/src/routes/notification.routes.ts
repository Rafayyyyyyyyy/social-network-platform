import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validateQuery } from "../middleware/validate";
import { feedQuerySchema } from "../utils/post.schemas"; // shape is identical (cursor + limit); reused rather than duplicated
import {
  listNotificationsHandler,
  markAsReadHandler,
  markAllAsReadHandler,
  getUnreadCountHandler,
} from "../controllers/notification.controller";

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

notificationRouter.get("/", validateQuery(feedQuerySchema), listNotificationsHandler);
notificationRouter.get("/unread-count", getUnreadCountHandler);
notificationRouter.patch("/:notificationId/read", markAsReadHandler);
notificationRouter.patch("/read-all", markAllAsReadHandler);
