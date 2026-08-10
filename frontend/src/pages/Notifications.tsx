import { useEffect, useState } from "react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type Notification,
} from "../lib/notificationsApi";
import { describeNotification } from "../lib/notificationText";
import { SkeletonList } from "../components/Skeleton";
import { getSocket } from "../lib/socket";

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

    const socket = getSocket();
    if (!socket) return;

    // The socket payload is now the full Notification row (see backend
    // like/comment/friendship services), so it can be prepended directly
    // without a refetch.
    const handleNew = (n: Notification) => {
      setNotifications((prev) => (prev.some((item) => item.id === n.id) ? prev : [n, ...prev]));
    };
    socket.on("notification:new", handleNew);
    return () => {
      socket.off("notification:new", handleNew);
    };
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
        <SkeletonList rows={5} />
      ) : notifications.length === 0 ? (
        <div className="px-6 py-16 text-center animate-fade-in">
          <p className="font-display text-lg text-text-primary mb-1">All quiet for now</p>
          <p className="text-text-muted text-sm">
            Likes, comments, and friend requests will show up here.
          </p>
        </div>
      ) : (
        <ul>
          {notifications.map((n) => (
            <li key={n.id} className="animate-fade-in [animation-fill-mode:backwards]">
              <button
                onClick={() => handleClick(n)}
                className={`w-full text-left px-6 py-4 border-b border-surface-alt flex items-start gap-3 transition-colors ${
                  n.read ? "hover:bg-surface/50" : "bg-surface-alt/40 hover:bg-surface-alt/60"
                }`}
              >
                {!n.read && <span className="w-2 h-2 rounded-full bg-accent mt-1.5 shrink-0" />}
                <div className={n.read ? "pl-5" : ""}>
                  <p className="text-sm text-text-primary">{describeNotification(n)}</p>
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
