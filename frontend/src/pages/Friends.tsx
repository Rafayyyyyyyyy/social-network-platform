import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  getFriends,
  getPendingRequests,
  sendFriendRequest,
  respondToFriendRequest,
  type FriendRequest,
} from "../lib/friendsApi";
import type { PostAuthor } from "../lib/types";
import { getSocket } from "../lib/socket";
import { SkeletonList } from "../components/Skeleton";

function Avatar({ name, isOnline }: { name: string; isOnline?: boolean }) {
  return (
    <div className="relative shrink-0">
      <div className="w-9 h-9 rounded-full bg-surface-alt flex items-center justify-center font-display text-accent text-sm">
        {name.charAt(0).toUpperCase()}
      </div>
      {isOnline && (
        <span
          title="Online"
          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success border-2 border-surface"
        />
      )}
    </div>
  );
}

export default function Friends() {
  const [friends, setFriends] = useState<PostAuthor[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [username, setUsername] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendStatus, setSendStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function refresh() {
    const [friendsList, pending] = await Promise.all([getFriends(), getPendingRequests()]);
    setFriends(friendsList);
    setIncoming(pending.incoming);
    setOutgoing(pending.outgoing);
  }

  useEffect(() => {
    refresh().finally(() => setIsLoading(false));

    const socket = getSocket();
    if (!socket) return;

    // Presence updates arrive per-friend as they connect/disconnect —
    // patch just that one entry rather than re-fetching the whole list.
    const handlePresence = (payload: { userId: string; status: "online" | "offline" }) => {
      setFriends((prev) =>
        prev.map((f) => (f.id === payload.userId ? { ...f, isOnline: payload.status === "online" } : f))
      );
    };
    socket.on("presence:update", handlePresence);
    return () => {
      socket.off("presence:update", handlePresence);
    };
  }, []);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    setSendError(null);
    setSendStatus(null);
    try {
      await sendFriendRequest(username);
      setSendStatus(`Friend request sent to @${username}`);
      setUsername("");
      refresh();
    } catch (err: any) {
      setSendError(err?.response?.data?.error ?? "Couldn't send that request.");
    }
  }

  async function handleRespond(friendshipId: string, action: "ACCEPT" | "DECLINE") {
    await respondToFriendRequest(friendshipId, action);
    refresh();
  }

  return (
    <div className="max-w-2xl mx-auto">
      <header className="px-6 py-5 border-b border-surface-alt">
        <h1 className="font-display text-xl text-text-primary">Friends</h1>
      </header>

      <form onSubmit={handleSend} className="px-6 py-5 border-b border-surface-alt">
        <label htmlFor="add-friend" className="block text-sm text-text-muted mb-1.5">
          Add a friend by username
        </label>
        <div className="flex gap-2">
          <input
            id="add-friend"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="janedoe"
            className="flex-1 px-3 py-2 rounded-md bg-surface-alt border border-surface-alt text-text-primary placeholder:text-text-muted/50 focus:border-accent outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={!username.trim()}
            className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-bg text-sm font-medium transition-colors disabled:opacity-40"
          >
            Send request
          </button>
        </div>
        {sendError && (
          <p role="alert" className="text-sm text-danger mt-2">
            {sendError}
          </p>
        )}
        {sendStatus && <p className="text-sm text-success mt-2">{sendStatus}</p>}
      </form>

      {isLoading ? (
        <SkeletonList rows={5} />
      ) : (
        <>
          {incoming.length > 0 && (
            <section className="px-6 py-5 border-b border-surface-alt">
              <h2 className="font-display text-base text-text-primary mb-3">Incoming requests</h2>
              <ul className="space-y-3">
                {incoming.map((req) => (
                  <li key={req.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={req.requester!.displayName} />
                      <div className="min-w-0">
                        <p className="text-sm text-text-primary truncate">{req.requester!.displayName}</p>
                        <p className="text-xs text-text-muted truncate">@{req.requester!.username}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleRespond(req.id, "ACCEPT")}
                        className="px-3 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-bg text-xs font-medium transition-colors"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleRespond(req.id, "DECLINE")}
                        className="px-3 py-1.5 rounded-full bg-surface-alt hover:bg-surface-alt/70 text-text-muted text-xs font-medium transition-colors"
                      >
                        Decline
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {outgoing.length > 0 && (
            <section className="px-6 py-5 border-b border-surface-alt">
              <h2 className="font-display text-base text-text-primary mb-3">Sent requests</h2>
              <ul className="space-y-3">
                {outgoing.map((req) => (
                  <li key={req.id} className="flex items-center gap-3">
                    <Avatar name={req.addressee!.displayName} />
                    <div className="min-w-0">
                      <p className="text-sm text-text-primary truncate">{req.addressee!.displayName}</p>
                      <p className="text-xs text-text-muted truncate">
                        @{req.addressee!.username} · waiting for a response
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="px-6 py-5">
            <h2 className="font-display text-base text-text-primary mb-3">
              Your friends {friends.length > 0 && `(${friends.length})`}
            </h2>
            {friends.length === 0 ? (
              <p className="text-text-muted text-sm">
                No friends yet — send a request above to start building your network.
              </p>
            ) : (
              <ul className="space-y-3">
                {friends.map((friend) => (
                  <li key={friend.id} className="animate-fade-in [animation-fill-mode:backwards]">
                    <Link to={`/profile/${friend.username}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                      <Avatar name={friend.displayName} isOnline={friend.isOnline} />
                      <div className="min-w-0">
                        <p className="text-sm text-text-primary truncate">{friend.displayName}</p>
                        <p className="text-xs text-text-muted truncate">
                          @{friend.username}
                          {friend.isOnline && <span className="text-success ml-1.5">· online</span>}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
