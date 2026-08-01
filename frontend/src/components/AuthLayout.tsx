import type { ReactNode } from "react";

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8 justify-center">
          {/* Signature motif: three connected dots, echoing the "thread"
              concept used throughout the app (avatar -> post -> replies) */}
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          <span className="w-6 h-px bg-accent/40" />
          <span className="w-1.5 h-1.5 rounded-full bg-accent/70" />
          <span className="w-6 h-px bg-accent/40" />
          <span className="w-1.5 h-1.5 rounded-full bg-accent/40" />
        </div>

        <h1 className="font-display text-3xl text-text-primary text-center mb-1">{title}</h1>
        <p className="text-text-muted text-center text-sm mb-8">{subtitle}</p>

        <div className="bg-surface border border-surface-alt rounded-lg p-6">{children}</div>
      </div>
    </div>
  );
}
