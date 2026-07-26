import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { updateProfileSchema, updatePrivacySettingsSchema } from "../utils/user.schemas";
import {
  getProfileHandler,
  updateProfileHandler,
  getPrivacySettingsHandler,
  updatePrivacySettingsHandler,
} from "../controllers/user.controller";

export const userRouter = Router();

// Public route (optionalAuth): anonymous visitors can view PUBLIC profiles,
// logged-in friends see FRIENDS_ONLY content too — same endpoint, the
// service layer decides what's returned.
userRouter.get("/:username", optionalAuth, getProfileHandler);

// Everything below requires a logged-in user acting on their own account.
userRouter.patch("/me/profile", requireAuth, validate(updateProfileSchema), updateProfileHandler);
userRouter.get("/me/privacy", requireAuth, getPrivacySettingsHandler);
userRouter.patch(
  "/me/privacy",
  requireAuth,
  validate(updatePrivacySettingsSchema),
  updatePrivacySettingsHandler
);
