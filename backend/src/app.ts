// The Express app itself — middleware setup and route mounting.
//
// Kept separate from index.ts (which actually starts the server) so the
// app can be imported directly into tests without opening a real port.
// This is a standard pattern: app.ts = "what the server does",
// index.ts = "how the server runs".

import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env";
import { authRouter } from "./routes/auth.routes";
import { userRouter } from "./routes/user.routes";
import { friendshipRouter } from "./routes/friendship.routes";
import { postRouter } from "./routes/post.routes";
import { notificationRouter } from "./routes/notification.routes";

export const app = express();

// --- Security & parsing middleware ---

// helmet sets a batch of security-related HTTP headers (e.g. disabling
// X-Powered-By, setting sensible defaults for content-type sniffing
// protection). Zero config needed for sane defaults.
app.use(helmet());

// Only allow requests from our known frontend origin, and allow cookies
// to be sent cross-origin (needed for the refresh-token cookie later).
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Basic rate limiting on all routes as a first line of defense against
// brute-force/abuse. Auth-specific routes will get a stricter limit
// layered on top in Phase 1.3.
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// --- Routes ---

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/friends", friendshipRouter);
app.use("/api/posts", postRouter);
app.use("/api/notifications", notificationRouter);
