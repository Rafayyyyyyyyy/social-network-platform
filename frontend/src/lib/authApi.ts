import { api } from "./api";
import { decodeAccessToken } from "./jwt";
import type { CurrentUser } from "../store/authStore";

interface AuthResponse {
  accessToken: string;
}

// After getting a bare access token back from the backend, we decode it
// for id/username, then fetch the full profile (bio, avatar, etc.) in one
// extra call. Adding a dedicated "/auth/me" endpoint that returns full
// user data directly would save this round trip — worth doing if this
// pattern gets used more, noted here rather than silently duplicated.
async function buildCurrentUser(accessToken: string): Promise<CurrentUser> {
  const { username } = decodeAccessToken(accessToken);
  const { data } = await api.get(`/users/${username}`);
  return {
    id: data.id,
    username: data.username,
    displayName: data.displayName,
    avatarUrl: data.avatarUrl ?? null,
  };
}

export async function signup(input: {
  email: string;
  username: string;
  password: string;
  displayName: string;
}): Promise<{ accessToken: string; user: CurrentUser }> {
  const { data } = await api.post<AuthResponse>("/auth/signup", input);
  const user = await buildCurrentUser(data.accessToken);
  return { accessToken: data.accessToken, user };
}

export async function login(input: {
  emailOrUsername: string;
  password: string;
}): Promise<{ accessToken: string; user: CurrentUser }> {
  const { data } = await api.post<AuthResponse>("/auth/login", input);
  const user = await buildCurrentUser(data.accessToken);
  return { accessToken: data.accessToken, user };
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

// Called once on app load: tries to silently exchange the httpOnly
// refresh cookie (if the browser still has a valid one from a previous
// session) for a fresh access token, so returning users don't have to
// log in again every time they open the tab.
export async function trySilentRefresh(): Promise<{ accessToken: string; user: CurrentUser } | null> {
  try {
    const { data } = await api.post<AuthResponse>("/auth/refresh");
    const user = await buildCurrentUser(data.accessToken);
    return { accessToken: data.accessToken, user };
  } catch {
    return null;
  }
}
