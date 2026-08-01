import { api } from "./api";

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  bio?: string | null;
  avatarUrl: string | null;
  coverUrl?: string | null;
  createdAt?: string;
  isPrivate: boolean;
  friendCount: number | null;
}

export async function getProfile(username: string): Promise<Profile> {
  const { data } = await api.get<Profile>(`/users/${username}`);
  return data;
}
