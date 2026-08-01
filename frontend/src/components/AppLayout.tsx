import { useEffect, useState } from "react";
import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { logout } from "../lib/authApi";
import { getUnreadCount } from "../lib/notificationsApi";
import { getSocket } from "../lib/socket";

const navItems = [
  { to: "/", label: "Feed", icon: "◐" },
  { to: "/friends", label: "Friends", icon: "◇" },
  { to: "/notifications", label: "Notifications", icon: "◈" },
];

export default function AppLayout() {
  const { user, clearAuth } = useAuthStore();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    getUnreadCount().then(setUnreadCount);

    const socket = getSocket();
    if (!socket) return;

    // Live-increments the badge the instant a notification arrives,
    // without waiting for a page refresh or re-fetch.
    const handleNew = () => setUnreadCount((c) => c + 1);
    socket.on("notification:new", handleNew);
    return () => {
      socket.off("notification:new", handleNew);
    };
  }, []);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      clearAuth();
    }
  }

  return (
    <div className="min-h-screen flex">
      <aside className="w-60 shrink-0 border-r border-surface-alt bg-surface flex flex-col">
        <div className="px-6 py-6">
          <span className="font-display text-2xl text-text-primary tracking-tight">Thread</span>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={() => item.to === "/notifications" && setUnreadCount(0)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md font-body text-sm transition-colors ${
                  isActive
                    ? "bg-surface-alt text-accent"
                    : "text-text-muted hover:text-text-primary hover:bg-surface-alt/60"
                }`
              }
            >
              <span aria-hidden className="text-base">
                {item.icon}
              </span>
              {item.label}
              {item.to === "/notifications" && unreadCount > 0 && (
                <span className="ml-auto bg-accent text-bg text-[11px] font-mono font-medium rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="p-4 border-t border-surface-alt">
            <Link to={`/profile/${user.username}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-9 h-9 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent text-sm">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm text-text-primary truncate">{user.displayName}</p>
                <p className="text-xs text-text-muted truncate">@{user.username}</p>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              className="mt-3 w-full text-left text-xs text-text-muted hover:text-danger transition-colors"
            >
              Log out
            </button>
          </div>
        )}
      </aside>

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
