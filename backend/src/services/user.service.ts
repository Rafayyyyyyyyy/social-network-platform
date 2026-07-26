import { prisma } from "../config/prisma";
import { areFriends } from "./friendship.service";

export class UserError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

interface ProfileUpdateInput {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
}

interface PrivacyUpdateInput {
  profileVisibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
  postsVisibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
  friendListVisibility?: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE";
  allowFriendRequests?: boolean;
  showOnlineStatus?: boolean;
}

// The single source of truth for "can viewerId see this profile field".
// Every place that returns profile data funnels through here so the
// privacy rule only has to be correct in one place.
async function resolveVisibility(
  viewerId: string | null,
  targetUserId: string,
  visibility: "PUBLIC" | "FRIENDS_ONLY" | "PRIVATE"
): Promise<boolean> {
  if (viewerId === targetUserId) return true; // always see your own data
  if (visibility === "PUBLIC") return true;
  if (visibility === "PRIVATE") return false;
  // FRIENDS_ONLY
  if (!viewerId) return false;
  return areFriends(viewerId, targetUserId);
}

export async function getProfileByUsername(viewerId: string | null, username: string) {
  const user = await prisma.user.findUnique({
    where: { username },
    include: { privacySettings: true },
  });

  if (!user) {
    throw new UserError("User not found", 404);
  }

  const settings = user.privacySettings;
  const profileVisible = settings
    ? await resolveVisibility(viewerId, user.id, settings.profileVisibility)
    : true; // default-safe fallback; every user should have settings via signup

  if (!profileVisible) {
    // Return the minimum "this user exists" shape rather than a 404 —
    // a 404 would let people probe for which usernames exist at all.
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      isPrivate: true as const,
    };
  }

  const friendListVisible = settings
    ? await resolveVisibility(viewerId, user.id, settings.friendListVisibility)
    : true;

  const friendCount = await prisma.friendship.count({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: user.id }, { addresseeId: user.id }],
    },
  });

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    coverUrl: user.coverUrl,
    createdAt: user.createdAt,
    isPrivate: false as const,
    friendCount: friendListVisible ? friendCount : null,
  };
}

export async function updateProfile(userId: string, input: ProfileUpdateInput) {
  return prisma.user.update({
    where: { id: userId },
    data: input,
    select: {
      id: true,
      username: true,
      displayName: true,
      bio: true,
      avatarUrl: true,
      coverUrl: true,
    },
  });
}

export async function getPrivacySettings(userId: string) {
  const settings = await prisma.privacySettings.findUnique({ where: { userId } });
  if (!settings) {
    throw new UserError("Privacy settings not found", 404);
  }
  return settings;
}

export async function updatePrivacySettings(userId: string, input: PrivacyUpdateInput) {
  return prisma.privacySettings.update({
    where: { userId },
    data: input,
  });
}
