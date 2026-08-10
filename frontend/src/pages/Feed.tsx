import { useEffect, useState, useCallback } from "react";
import { getFeed } from "../lib/postsApi";
import type { Post } from "../lib/types";
import PostComposer from "../components/PostComposer";
import PostCard from "../components/PostCard";
import { SkeletonFeed } from "../components/Skeleton";

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    getFeed()
      .then((res) => {
        setPosts(res.items);
        setNextCursor(res.nextCursor);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const loadMore = useCallback(async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await getFeed(nextCursor);
      setPosts((prev) => [...prev, ...res.items]);
      setNextCursor(res.nextCursor);
    } finally {
      setIsLoadingMore(false);
    }
  }, [nextCursor, isLoadingMore]);

  function handlePostCreated(post: Post) {
    setPosts((prev) => [post, ...prev]);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <header className="px-6 py-5 border-b border-surface-alt">
        <h1 className="font-display text-xl text-text-primary">Your feed</h1>
      </header>

      <PostComposer onPostCreated={handlePostCreated} />

      {isLoading ? (
        <SkeletonFeed />
      ) : posts.length === 0 ? (
        <div className="px-6 py-16 text-center animate-fade-in">
          <p className="font-display text-lg text-text-primary mb-1">Nothing here yet</p>
          <p className="text-text-muted text-sm">
            Posts from you and your friends will show up here as soon as someone starts a thread.
          </p>
        </div>
      ) : (
        <>
          {posts.map((post, i) => (
            <div
              key={post.id}
              className="animate-fade-in [animation-fill-mode:backwards]"
              style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }}
            >
              <PostCard post={post} />
            </div>
          ))}
          {nextCursor && (
            <div className="px-6 py-6 text-center">
              <button
                onClick={loadMore}
                disabled={isLoadingMore}
                className="text-sm text-accent hover:text-accent-hover disabled:opacity-50"
              >
                {isLoadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
