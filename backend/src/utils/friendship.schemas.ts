import { z } from "zod";

export const sendFriendRequestSchema = z.object({
  username: z.string().min(1),
});

export const respondToFriendRequestSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"]),
});
