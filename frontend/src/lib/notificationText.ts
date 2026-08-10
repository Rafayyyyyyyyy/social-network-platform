import type { Notification } from "./notificationsApi";

// Single source of truth for turning a notification into human-readable
// text — used by both the Notifications page and the live toast popup,
// so the wording never drifts between the two.
export function describeNotification(n: Notification): string {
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
