import { z } from "zod";

export const createPostSchema = z.object({
  content: z.string().min(1).max(5000),
  mediaUrls: z.array(z.string().url()).max(10).optional().default([]),
  visibility: z.enum(["PUBLIC", "FRIENDS_ONLY", "PRIVATE"]).optional().default("FRIENDS_ONLY"),
});

export const updatePostSchema = z.object({
  content: z.string().min(1).max(5000).optional(),
  mediaUrls: z.array(z.string().url()).max(10).optional(),
  visibility: z.enum(["PUBLIC", "FRIENDS_ONLY", "PRIVATE"]).optional(),
});

export const feedQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});
