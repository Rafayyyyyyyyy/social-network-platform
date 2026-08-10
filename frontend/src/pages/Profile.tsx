import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { getProfile, type Profile } from "../lib/usersApi";
import { getUserPosts } from "../lib/postsApi";
import { sendFriendRequest } from "../lib/friendsApi";
import type { Post } from "../lib/types";
import PostCard from "../components/PostCard";
import { SkeletonFeed } from "../components/Skeleton";

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const currentUser = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [requestStatus, setRequestStatus] = useState<"idle" | "sent" | "error">("idle");

  const isOwnProfile = currentUser?.username === username;

  useEffect(() => {
    if (!username) return;
    setIsLoading(true);
    setRequestStatus("idle");

    getProfile(username)
      .then((p) => {
        setProfile(p);
        if (!p.isPrivate) {
          return getUserPosts(username).then((res) => setPosts(res.items));
        }
      })
      .finally(() => setIsLoading(false));
  }, [username]);

  async function handleAddFriend() {
    if (!username) return;
    try {
      await sendFriendRequest(username);
      setRequestStatus("sent");
    } catch {
      setRequestStatus("error");
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="px-6 py-8 border-b border-surface-alt flex items-center gap-4 animate-pulse">
          <div className="w-16 h-16 rounded-full bg-surface-alt shrink-0" />
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-surface-alt" />
            <div className="h-3 w-20 rounded bg-surface-alt" />
          </div>
        </div>
        <SkeletonFeed />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <p className="font-display text-lg text-text-primary">User not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="px-6 py-8 border-b border-surface-alt">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent text-2xl">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-xl text-text-primary">{profile.displayName}</h1>
              <p className="text-text-muted text-sm">@{profile.username}</p>
            </div>
          </div>

          {!isOwnProfile && requestStatus !== "sent" && (
            <button
              onClick={handleAddFriend}
              className="px-4 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-bg text-sm font-medium transition-colors"
            >
              Add friend
            </button>
          )}
          {requestStatus === "sent" && (
            <span className="text-sm text-success">Request sent</span>
          )}
          {requestStatus === "error" && (
            <span className="text-sm text-danger">Couldn't send request</span>
          )}
        </div>

        {profile.isPrivate ? (
          <p className="mt-4 text-text-muted text-sm">
            This profile is private. Add {profile.displayName} as a friend to see their posts.
          </p>
        ) : (
          <>
            {profile.bio && <p className="mt-4 text-text-primary text-sm">{profile.bio}</p>}
            {profile.friendCount !== null && (
              <p className="mt-3 text-text-muted text-xs font-mono">{profile.friendCount} friends</p>
            )}
          </>
        )}
      </div>

      {!profile.isPrivate && (
        <>
          {posts.length === 0 ? (
            <p className="px-6 py-10 text-text-muted text-sm text-center">No posts yet.</p>
          ) : (
            posts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </>
      )}
    </div>
  );
}
