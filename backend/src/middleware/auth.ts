import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../utils/jwt";

// Extends Express's Request type so `req.user` is typed everywhere
// downstream instead of `any`.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; username: string };
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, username: payload.username };
    return next();
  } catch {
    // Covers both expired and tampered/invalid tokens deliberately with
    // one generic message — leaking *why* a token failed helps attackers
    // more than it helps legitimate users.
    return res.status(401).json({ error: "Invalid or expired access token" });
  }
}

// Like requireAuth, but never blocks the request. Used on routes that
// return different content for logged-in vs anonymous viewers (e.g.
// public profiles), where "not logged in" is a valid state, not an error.
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length);
    try {
      const payload = verifyAccessToken(token);
      req.user = { id: payload.sub, username: payload.username };
    } catch {
      // Invalid/expired token on an optional route: proceed as anonymous
      // rather than rejecting — the route itself decides what anonymous
      // users can see.
    }
  }

  next();
}
