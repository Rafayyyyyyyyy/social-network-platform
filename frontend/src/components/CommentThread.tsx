import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { getComments, createComment } from "../lib/commentsApi";
import { getSocket } from "../lib/socket";
import { useAuthStore } from "../store/authStore";
import type { Comment } from "../lib/types";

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

// TYPING_TIMEOUT is how long we wait after the last keystroke before
// telling the room this user stopped typing — long enough to survive
// normal pauses between words, short enough that a "typing…" indicator
// doesn't linger after someone actually stops.
const TYPING_TIMEOUT_MS = 2000;

export default function CommentThread({
  postId,
  onCommentAdded,
}: {
  postId: string;
  onCommentAdded?: () => void;
}) {
  const currentUser = useAuthStore((s) => s.user);
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    getComments(postId)
      .then((res) => {
        if (!cancelled) setComments(res.items);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    const socket = getSocket();
    if (!socket) return;

    socket.emit("post:join", postId);

    const handleNewComment = (comment: Comment) => {
      if (comment.postId !== postId) return;
      setComments((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        onCommentAdded?.();
        return [...prev, comment];
      });
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(comment.authorId);
        return next;
      });
    };

    const handleTypingStart = (payload: { userId: string; username: string; postId: string }) => {
      if (payload.postId !== postId || payload.userId === currentUser?.id) return;
      setTypingUsers((prev) => new Map(prev).set(payload.userId, payload.username));
    };

    const handleTypingStop = (payload: { userId: string; postId: string }) => {
      if (payload.postId !== postId) return;
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(payload.userId);
        return next;
      });
    };

    socket.on("comment:new", handleNewComment);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    return () => {
      cancelled = true;
      socket.emit("post:leave", postId);
      socket.off("comment:new", handleNewComment);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (isTypingRef.current) socket.emit("typing:stop", postId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  function handleChange(value: string) {
    setContent(value);
    const socket = getSocket();
    if (!socket) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing:start", postId);
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit("typing:stop", postId);
    }, TYPING_TIMEOUT_MS);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setIsSubmitting(true);
    try {
      const comment = await createComment(postId, content);
      setComments((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        onCommentAdded?.();
        return [...prev, comment];
      });
      setContent("");
      const socket = getSocket();
      if (socket && isTypingRef.current) {
        isTypingRef.current = false;
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        socket.emit("typing:stop", postId);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const typingLabel =
    typingUsers.size === 1
      ? `${[...typingUsers.values()][0]} is typing…`
      : typingUsers.size > 1
        ? `${typingUsers.size} people are typing…`
        : null;

  return (
    <div className="mt-4 pt-3 border-t border-surface-alt/70 animate-fade-in">
      {isLoading ? (
        <div className="space-y-3 py-2">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-2.5 animate-pulse">
              <div className="w-7 h-7 rounded-full bg-surface-alt shrink-0" />
              <div className="flex-1 space-y-1.5 pt-1">
                <div className="h-2.5 w-24 rounded bg-surface-alt" />
                <div className="h-2.5 w-40 rounded bg-surface-alt" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="space-y-3 py-1">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-2.5 animate-fade-in">
              <Link
                to={`/profile/${c.author.username}`}
                className="w-7 h-7 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent text-xs shrink-0 hover:opacity-80 transition-opacity"
              >
                {c.author.displayName.charAt(0).toUpperCase()}
              </Link>
              <div className="min-w-0 bg-surface-alt/50 rounded-2xl px-3 py-1.5">
                <div className="flex items-baseline gap-1.5">
                  <Link
                    to={`/profile/${c.author.username}`}
                    className="font-medium text-text-primary text-xs hover:text-accent transition-colors"
                  >
                    {c.author.displayName}
                  </Link>
                  <span className="text-text-muted text-[11px] font-mono">{timeAgo(c.createdAt)}</span>
                </div>
                <p className="text-text-primary text-sm leading-snug whitespace-pre-wrap break-words">
                  {c.content}
                </p>
              </div>
            </li>
          ))}
          {comments.length === 0 && (
            <li className="text-text-muted text-xs py-1">No replies yet — start the conversation.</li>
          )}
        </ul>
      )}

      <div className="h-4 text-xs text-accent/80 italic flex items-center gap-1">
        {typingLabel && (
          <>
            <span className="flex gap-0.5">
              <span className="w-1 h-1 rounded-full bg-accent/80 animate-typing-dot [animation-delay:0ms]" />
              <span className="w-1 h-1 rounded-full bg-accent/80 animate-typing-dot [animation-delay:150ms]" />
              <span className="w-1 h-1 rounded-full bg-accent/80 animate-typing-dot [animation-delay:300ms]" />
            </span>
            {typingLabel}
          </>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-1">
        <div className="w-7 h-7 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent text-xs shrink-0">
          {currentUser?.displayName.charAt(0).toUpperCase()}
        </div>
        <input
          value={content}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Reply…"
          maxLength={2000}
          className="flex-1 bg-surface-alt/50 rounded-full px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted/60 outline-none border border-transparent focus:border-accent transition-colors"
        />
        <button
          type="submit"
          disabled={isSubmitting || !content.trim()}
          className="text-accent hover:text-accent-hover disabled:opacity-30 disabled:hover:text-accent text-sm font-medium shrink-0 transition-colors"
        >
          Reply
        </button>
      </form>
    </div>
  );
}
