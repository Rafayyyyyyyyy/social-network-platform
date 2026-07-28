import Redis from "ioredis";
import { env } from "./env";

// The Socket.io Redis adapter requires two separate Redis connections:
// one for publishing events, one for subscribing. Using a single shared
// connection for both isn't supported by the underlying pub/sub protocol.
export const redis = new Redis(env.REDIS_URL);
export const redisSub = redis.duplicate();

// ioredis clients are EventEmitters — an unhandled 'error' event on one
// crashes the whole Node process, not just logs a warning. These handlers
// are required, not optional logging.
redis.on("error", (err) => console.error("Redis client error:", err));
redisSub.on("error", (err) => console.error("Redis subscriber error:", err));
