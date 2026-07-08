import { useEffect, useRef } from "react";

import { useNotifications } from "../context/NotificationContext.jsx";

export default function NotificationBell() {
  const { notifications, unreadCount, open, setOpen, openNotification } = useNotifications();
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, setOpen]);

  return (
    <div className="notification-wrapper" ref={containerRef}>
      <button
        type="button"
        className="icon-button notification-trigger"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-dropdown" role="menu">
          <div className="notification-dropdown-header">
            <strong>Notifications</strong>
            {unreadCount > 0 && <span className="notification-unread-count">{unreadCount} unread</span>}
          </div>
          <div className="notification-list">
            {notifications.length === 0 && (
              <p className="notification-empty">You have no notifications yet.</p>
            )}
            {notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                className={`notification-item ${notification.is_read ? "read" : "unread"}`}
                onClick={() => openNotification(notification)}
              >
                <span>{notification.message}</span>
                <time>{formatTime(notification.created_at)}</time>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function formatTime(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
