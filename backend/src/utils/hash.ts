import argon2 from "argon2";
import crypto from "crypto";

// argon2id is the recommended variant: resistant to both GPU cracking
// (like argon2i) and side-channel attacks (like argon2d) simultaneously.
export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  return argon2.verify(hash, plain);
}

// We don't store raw refresh tokens in the DB — if the database were ever
// leaked, raw tokens would let an attacker impersonate every user
// indefinitely. Storing a SHA-256 hash means a DB leak alone isn't enough;
// hashing here is fast on purpose (unlike password hashing) since this is
// just a lookup key, not a brute-force target on its own.
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
