import { useEffect, useState } from "react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type Notification,
} from "../lib/notificationsApi";

function describe(n: Notification): string {
  switch (n.type) {
    case "LIKE":
      return `${n.actor.displayName} liked your post`;
    case "COMMENT":
      return `${n.actor.displayName} commented on your post`;
    case "FRIEND_REQUEST":
      return `${n.actor.displayName} sent you a friend request`;
    case "FRIEND_ACCEPT":
      return `${n.actor.displayName} accepted your friend request`;
    case "MENTION":
      return `${n.actor.displayName} mentioned you`;
    default:
      return "New notification";
  }
}

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getNotifications()
      .then((res) => setNotifications(res.items))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleClick(n: Notification) {
    if (n.read) return;
    setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
    await markNotificationRead(n.id);
  }

  async function handleMarkAllRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    await markAllNotificationsRead();
  }

  const hasUnread = notifications.some((n) => !n.read);

  return (
    <div className="max-w-2xl mx-auto">
      <header className="px-6 py-5 border-b border-surface-alt flex items-center justify-between">
        <h1 className="font-display text-xl text-text-primary">Notifications</h1>
        {hasUnread && (
          <button
            onClick={handleMarkAllRead}
            className="text-xs text-accent hover:text-accent-hover"
          >
            Mark all as read
          </button>
        )}
      </header>

      {isLoading ? (
        <p className="px-6 py-8 text-text-muted text-sm">Loading…</p>
      ) : notifications.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="font-display text-lg text-text-primary mb-1">All quiet for now</p>
          <p className="text-text-muted text-sm">
            Likes, comments, and friend requests will show up here.
          </p>
        </div>
      ) : (
        <ul>
          {notifications.map((n) => (
            <li key={n.id}>
              <button
                onClick={() => handleClick(n)}
                className={`w-full text-left px-6 py-4 border-b border-surface-alt flex items-start gap-3 transition-colors ${
                  n.read ? "hover:bg-surface/50" : "bg-surface-alt/40 hover:bg-surface-alt/60"
                }`}
              >
                {!n.read && <span className="w-2 h-2 rounded-full bg-accent mt-1.5 shrink-0" />}
                <div className={n.read ? "pl-5" : ""}>
                  <p className="text-sm text-text-primary">{describe(n)}</p>
                  <p className="text-xs text-text-muted font-mono mt-0.5">{timeAgo(n.createdAt)}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
