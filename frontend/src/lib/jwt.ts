// Decodes a JWT payload without verifying the signature — safe here
// because this token just came directly from our own /auth/login or
// /auth/signup response; we're not trusting a token from an untrusted
// source, just reading back the id/username we were already given.
export function decodeAccessToken(token: string): { sub: string; username: string } {
  const payload = token.split(".")[1];
  const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  return { sub: decoded.sub, username: decoded.username };
}
