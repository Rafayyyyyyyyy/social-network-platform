import { useState } from "react";
import { Link } from "react-router-dom";
import type { Post } from "../lib/types";
import { likePost, unlikePost } from "../lib/postsApi";

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export default function PostCard({ post }: { post: Post }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post._count.likes);

  async function toggleLike() {
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((c) => (wasLiked ? c - 1 : c + 1));
    try {
      if (wasLiked) {
        await unlikePost(post.id);
      } else {
        await likePost(post.id);
      }
    } catch {
      // revert optimistic update on failure
      setLiked(wasLiked);
      setLikeCount((c) => (wasLiked ? c + 1 : c - 1));
    }
  }

  return (
    <article className="flex gap-3 px-6 py-5 border-b border-surface-alt">
      <div className="flex flex-col items-center shrink-0">
        <Link to={`/profile/${post.author.username}`} className="w-10 h-10 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent hover:opacity-80 transition-opacity">
          {post.author.displayName.charAt(0).toUpperCase()}
        </Link>
        {/* Thread line: the signature element, a literal connecting line
            from avatar down toward wherever a reply thread would extend */}
        <div className="w-px flex-1 bg-surface-alt mt-2" />
      </div>

      <div className="flex-1 min-w-0 pb-1">
        <div className="flex items-baseline gap-2">
          <Link to={`/profile/${post.author.username}`} className="font-medium text-text-primary text-sm hover:text-accent transition-colors">
            {post.author.displayName}
          </Link>
          <span className="text-text-muted text-xs">@{post.author.username}</span>
          <span className="text-text-muted text-xs font-mono">· {timeAgo(post.createdAt)}</span>
        </div>

        <p className="mt-1.5 text-text-primary text-[15px] leading-relaxed whitespace-pre-wrap break-words">
          {post.content}
        </p>

        <div className="mt-3 flex items-center gap-5 text-text-muted text-sm">
          <button
            onClick={toggleLike}
            className={`flex items-center gap-1.5 transition-colors ${
              liked ? "text-accent" : "hover:text-accent"
            }`}
          >
            <span aria-hidden>{liked ? "♥" : "♡"}</span>
            <span className="font-mono text-xs">{likeCount}</span>
          </button>
          <span className="flex items-center gap-1.5">
            <span aria-hidden>◈</span>
            <span className="font-mono text-xs">{post._count.comments}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
