import { prisma } from "../config/prisma";
import { hashPassword, verifyPassword, hashToken } from "../utils/hash";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";

export class AuthError extends Error {
  constructor(message: string, public statusCode: number) {
    super(message);
  }
}

interface SignupInput {
  email: string;
  username: string;
  password: string;
  displayName: string;
}

export async function signup(input: SignupInput) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
  });

  if (existing) {
    throw new AuthError("Email or username already in use", 409);
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      username: input.username,
      passwordHash,
      displayName: input.displayName,
      // Every user gets default privacy settings on creation — this is
      // enforced here rather than relying on the client to set them, so
      // there's never a window where a user exists with undefined privacy.
      privacySettings: { create: {} },
    },
  });

  return issueTokenPair(user.id, user.username);
}

interface LoginInput {
  emailOrUsername: string;
  password: string;
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.emailOrUsername }, { username: input.emailOrUsername }],
    },
  });

  // Deliberately identical error for "no such user" and "wrong password" —
  // distinguishing them lets attackers enumerate valid usernames/emails.
  if (!user) {
    throw new AuthError("Invalid credentials", 401);
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) {
    throw new AuthError("Invalid credentials", 401);
  }

  return issueTokenPair(user.id, user.username);
}

export async function refresh(rawRefreshToken: string) {
  let payload: { sub: string };
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AuthError("Invalid or expired refresh token", 401);
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new AuthError("Refresh token no longer valid", 401);
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) {
    throw new AuthError("User no longer exists", 401);
  }

  // Rotate: revoke the used refresh token and issue a brand new pair.
  // This means a stolen-but-unused refresh token becomes worthless the
  // moment the legitimate user refreshes again, limiting the damage
  // window if one ever leaks.
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true },
  });

  return issueTokenPair(user.id, user.username);
}

export async function logout(rawRefreshToken: string) {
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash },
    data: { revoked: true },
  });
}

async function issueTokenPair(userId: string, username: string) {
  const accessToken = signAccessToken({ sub: userId, username });
  const refreshToken = signRefreshToken(userId);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // matches JWT_REFRESH_EXPIRES_IN=7d

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}
