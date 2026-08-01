import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "../store/authStore";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:4000";

let socket: Socket | null = null;

// Creates (or recreates) the socket connection using whatever access
// token is currently in the auth store. Called once on login and again
// whenever the token is refreshed, since Socket.io only reads `auth` at
// connect time — it won't pick up a new token on an already-open socket.
export function connectSocket(): Socket {
  if (socket) {
    socket.disconnect();
  }

  const token = useAuthStore.getState().accessToken;

  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: true,
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}
