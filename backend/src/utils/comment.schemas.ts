import { z } from "zod";

export const createCommentSchema = z.object({
  content: z.string().min(1).max(2000),
});

export const commentQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});
