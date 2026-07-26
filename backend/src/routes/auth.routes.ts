import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../middleware/validate";
import { signupSchema, loginSchema } from "../utils/auth.schemas";
import {
  signupHandler,
  loginHandler,
  refreshHandler,
  logoutHandler,
} from "../controllers/auth.controller";

export const authRouter = Router();

// Stricter limit than the app-wide default — auth endpoints are the
// classic brute-force target, so they get their own tighter ceiling.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

authRouter.post("/signup", authLimiter, validate(signupSchema), signupHandler);
authRouter.post("/login", authLimiter, validate(loginSchema), loginHandler);
authRouter.post("/refresh", refreshHandler);
authRouter.post("/logout", logoutHandler);
