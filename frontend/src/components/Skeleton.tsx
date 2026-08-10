// Shared shimmering loading placeholders. Kept intentionally simple —
// shape-matched blocks in the surface-alt tone with a subtle shimmer
// sweep — rather than a full content-aware skeleton per page, so every
// loading state in the app feels like one consistent system.

function Bar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded bg-surface-alt bg-[linear-gradient(90deg,transparent,rgba(245,243,238,0.06),transparent)] bg-[length:400px_100%] bg-no-repeat animate-shimmer ${className}`}
    />
  );
}

export function SkeletonPost() {
  return (
    <div className="flex gap-3 px-6 py-5 border-b border-surface-alt">
      <div className="flex flex-col items-center shrink-0">
        <div className="w-10 h-10 rounded-full bg-surface-alt bg-[linear-gradient(90deg,transparent,rgba(245,243,238,0.06),transparent)] bg-[length:400px_100%] bg-no-repeat animate-shimmer" />
      </div>
      <div className="flex-1 min-w-0 space-y-2.5 pt-0.5">
        <Bar className="h-3 w-40" />
        <Bar className="h-3.5 w-full" />
        <Bar className="h-3.5 w-4/5" />
        <div className="flex gap-5 pt-1">
          <Bar className="h-3 w-10" />
          <Bar className="h-3 w-10" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="w-9 h-9 rounded-full bg-surface-alt bg-[linear-gradient(90deg,transparent,rgba(245,243,238,0.06),transparent)] bg-[length:400px_100%] bg-no-repeat animate-shimmer shrink-0" />
      <div className="flex-1 space-y-2">
        <Bar className="h-2.5 w-32" />
        <Bar className="h-2.5 w-20" />
      </div>
    </div>
  );
}

export function SkeletonFeed() {
  return (
    <div>
      <SkeletonPost />
      <SkeletonPost />
      <SkeletonPost />
    </div>
  );
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="px-6 py-5 space-y-1">
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  );
}
