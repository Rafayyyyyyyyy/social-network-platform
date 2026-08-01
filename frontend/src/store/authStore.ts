import { create } from "zustand";

export interface CurrentUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface AuthState {
  accessToken: string | null;
  user: CurrentUser | null;
  isInitializing: boolean; // true until we've attempted the initial silent refresh
  setAuth: (accessToken: string, user: CurrentUser) => void;
  setAccessToken: (accessToken: string) => void;
  clearAuth: () => void;
  finishInitializing: () => void;
}

// Deliberately in-memory only, never localStorage/sessionStorage. An XSS
// vulnerability anywhere in the app could read localStorage directly;
// keeping the access token only in JS memory means it disappears on tab
// close/refresh, at which point we silently re-derive it from the
// httpOnly refresh cookie (see App.tsx's initial-load effect) — the
// refresh cookie itself is never readable by JS at all.
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isInitializing: true,
  setAuth: (accessToken, user) => set({ accessToken, user }),
  setAccessToken: (accessToken) => set({ accessToken }),
  clearAuth: () => set({ accessToken: null, user: null }),
  finishInitializing: () => set({ isInitializing: false }),
}));
