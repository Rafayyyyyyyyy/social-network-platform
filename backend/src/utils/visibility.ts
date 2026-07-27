import { areFriends } from "../services/friendship.service";

export type Visibility = "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";

// The single source of truth for "can viewerId see this thing owned by
// ownerId, given its visibility setting". Used identically for profile
// fields and for posts, so the privacy rule only has to be correct once.
export async function resolveVisibility(
  viewerId: string | null,
  ownerId: string,
  visibility: Visibility
): Promise<boolean> {
  if (viewerId === ownerId) return true; // always see your own content
  if (visibility === "PUBLIC") return true;
  if (visibility === "PRIVATE") return false;
  // FRIENDS_ONLY
  if (!viewerId) return false;
  return areFriends(viewerId, ownerId);
}
