import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/authStore";
import { trySilentRefresh } from "./lib/authApi";
import { connectSocket, disconnectSocket } from "./lib/socket";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import { ToastProvider } from "./components/ToastProvider";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Feed from "./pages/Feed";
import Friends from "./pages/Friends";
import Notifications from "./pages/Notifications";
import ProfilePage from "./pages/Profile";

export default function App() {
  const { setAuth, finishInitializing, isInitializing, accessToken } = useAuthStore();

  useEffect(() => {
    // On first load, we have no access token in memory (page refresh wipes
    // it by design — see authStore.ts). Try to silently trade the
    // httpOnly refresh cookie for a new one before deciding whether to
    // show the logged-out state.
    trySilentRefresh().then((result) => {
      if (result) {
        setAuth(result.accessToken, result.user);
      }
      finishInitializing();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connects the real-time socket whenever we have a valid session, and
  // tears it down on logout. Runs after every accessToken change (not
  // just once) so a token refresh also reconnects with the new token.
  useEffect(() => {
    if (accessToken) {
      connectSocket();
    } else {
      disconnectSocket();
    }
    return () => disconnectSocket();
  }, [accessToken]);

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <p className="font-display text-text-muted text-lg">Loading…</p>
      </div>
    );
  }

  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Feed />} />
            <Route path="friends" element={<Friends />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile/:username" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
