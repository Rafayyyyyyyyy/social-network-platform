import type { Request, Response } from "express";
import {
  getProfileByUsername,
  updateProfile,
  getPrivacySettings,
  updatePrivacySettings,
  UserError,
} from "../services/user.service";

export async function getProfileHandler(req: Request, res: Response) {
  try {
    // req.user is only present if requireAuth ran; profile viewing is
    // public-by-default so this route intentionally does NOT require auth.
    // If unauthenticated, viewerId is null and only PUBLIC content shows.
    const viewerId = req.user?.id ?? null;
    const profile = await getProfileByUsername(viewerId, req.params.username);
    return res.json(profile);
  } catch (err) {
    if (err instanceof UserError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Get profile error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function updateProfileHandler(req: Request, res: Response) {
  try {
    const updated = await updateProfile(req.user!.id, req.body);
    return res.json(updated);
  } catch (err) {
    console.error("Update profile error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function getPrivacySettingsHandler(req: Request, res: Response) {
  try {
    const settings = await getPrivacySettings(req.user!.id);
    return res.json(settings);
  } catch (err) {
    if (err instanceof UserError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Get privacy settings error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function updatePrivacySettingsHandler(req: Request, res: Response) {
  try {
    const updated = await updatePrivacySettings(req.user!.id, req.body);
    return res.json(updated);
  } catch (err) {
    console.error("Update privacy settings error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
