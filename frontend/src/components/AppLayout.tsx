import { useEffect, useState } from "react";
import { Outlet, NavLink, Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { logout } from "../lib/authApi";
import { getUnreadCount, type Notification } from "../lib/notificationsApi";
import { getSocket } from "../lib/socket";
import { useToast } from "./ToastProvider";
import { describeNotification } from "../lib/notificationText";

const navItems = [
  { to: "/", label: "Feed", icon: "◐" },
  { to: "/friends", label: "Friends", icon: "◇" },
  { to: "/notifications", label: "Notifications", icon: "◈" },
];

export default function AppLayout() {
  const { user, clearAuth } = useAuthStore();
  const [unreadCount, setUnreadCount] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    getUnreadCount().then(setUnreadCount);

    const socket = getSocket();
    if (!socket) return;

    // Live-increments the badge and pops a toast the instant a
    // notification arrives, without waiting for a page refresh or refetch.
    const handleNew = (n: Notification) => {
      setUnreadCount((c) => c + 1);
      showToast(describeNotification(n));
    };
    socket.on("notification:new", handleNew);
    return () => {
      socket.off("notification:new", handleNew);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      {/* Desktop sidebar — hidden below md, where the bottom nav takes over. */}
      <aside className="hidden md:flex w-60 shrink-0 border-r border-surface-alt bg-surface flex-col">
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

      {/* Mobile top bar — brand + logout, sidebar's job on small screens. */}
      <header className="md:hidden fixed top-0 inset-x-0 z-30 h-14 flex items-center justify-between px-4 border-b border-surface-alt bg-surface/95 backdrop-blur">
        <span className="font-display text-lg text-text-primary tracking-tight">Thread</span>
        {user && (
          <Link to={`/profile/${user.username}`} className="w-8 h-8 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent text-sm">
            {user.displayName.charAt(0).toUpperCase()}
          </Link>
        )}
      </header>

      <main className="flex-1 overflow-y-auto pt-14 pb-16 md:pt-0 md:pb-0">
        <Outlet />
      </main>

      {/* Mobile bottom nav — the sidebar's items, condensed into icons. */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 flex items-stretch border-t border-surface-alt bg-surface/95 backdrop-blur">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={() => item.to === "/notifications" && setUnreadCount(0)}
            className={({ isActive }) =>
              `relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] transition-colors ${
                isActive ? "text-accent" : "text-text-muted"
              }`
            }
          >
            <span aria-hidden className="text-lg leading-none">
              {item.icon}
            </span>
            {item.label}
            {item.to === "/notifications" && unreadCount > 0 && (
              <span className="absolute top-1 right-[calc(50%-20px)] bg-accent text-bg text-[10px] font-mono font-medium rounded-full px-1 min-w-[16px] text-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
