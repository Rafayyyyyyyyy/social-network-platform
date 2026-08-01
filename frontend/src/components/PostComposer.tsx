import { useState, type FormEvent } from "react";
import { createPost } from "../lib/postsApi";
import type { Post } from "../lib/types";

export default function PostComposer({ onPostCreated }: { onPostCreated: (post: Post) => void }) {
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "FRIENDS_ONLY">("FRIENDS_ONLY");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setIsSubmitting(true);
    try {
      const post = await createPost({ content, visibility });
      onPostCreated(post);
      setContent("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-6 py-5 border-b border-surface-alt">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Start a thread…"
        rows={3}
        maxLength={5000}
        className="w-full bg-transparent text-text-primary placeholder:text-text-muted/60 text-[15px] resize-none outline-none"
      />
      <div className="flex items-center justify-between mt-2">
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as "PUBLIC" | "FRIENDS_ONLY")}
          className="bg-surface-alt text-text-muted text-xs rounded px-2 py-1.5 outline-none border border-surface-alt focus:border-accent"
        >
          <option value="FRIENDS_ONLY">Friends only</option>
          <option value="PUBLIC">Public</option>
        </select>

        <button
          type="submit"
          disabled={isSubmitting || !content.trim()}
          className="px-4 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-bg text-sm font-medium transition-colors disabled:opacity-40"
        >
          {isSubmitting ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}
