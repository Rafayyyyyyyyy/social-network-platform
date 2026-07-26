import type { Request, Response } from "express";
import { signup, login, refresh, logout, AuthError } from "../services/auth.service";
import { env } from "../config/env";

// Centralized cookie options so the refresh token is always set/cleared
// consistently. httpOnly = client-side JS can never read it (XSS
// protection). secure = only sent over HTTPS in production. sameSite=lax
// balances CSRF protection with still allowing normal top-level navigation.
const REFRESH_COOKIE_NAME = "refreshToken";
const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, matches JWT_REFRESH_EXPIRES_IN
};

export async function signupHandler(req: Request, res: Response) {
  try {
    const { accessToken, refreshToken } = await signup(req.body);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
    return res.status(201).json({ accessToken });
  } catch (err) {
    if (err instanceof AuthError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function loginHandler(req: Request, res: Response) {
  try {
    const { accessToken, refreshToken } = await login(req.body);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
    return res.json({ accessToken });
  } catch (err) {
    if (err instanceof AuthError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Login error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function refreshHandler(req: Request, res: Response) {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawRefreshToken) {
    return res.status(401).json({ error: "No refresh token provided" });
  }

  try {
    const { accessToken, refreshToken } = await refresh(rawRefreshToken);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
    return res.json({ accessToken });
  } catch (err) {
    if (err instanceof AuthError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Refresh error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export async function logoutHandler(req: Request, res: Response) {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawRefreshToken) {
    await logout(rawRefreshToken);
  }
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
  return res.status(204).send();
}
