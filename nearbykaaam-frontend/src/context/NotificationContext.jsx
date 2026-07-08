import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getCurrentUser } from "../api/auth";
import apiClient from "../api/client";
import { buildWebSocketUrl, createWebSocketTicket } from "../api/websocket";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [authed, setAuthed] = useState(false);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get("/notifications/");
      const items = Array.isArray(data) ? data : [];
      setNotifications(items);
      setUnreadCount(items.filter((item) => !item.is_read).length);
    } catch {
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then(() => {
        if (!cancelled) {
          setAuthed(true);
          loadNotifications();
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthed(false);
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!authed) return;
    let reconnectTimer = null;
    let cancelled = false;
    let activeSocket = null;

    async function connect() {
      try {
        const ticket = await createWebSocketTicket();
        const wsUrl = buildWebSocketUrl("/ws/notifications/", { ticket });
        const ws = new WebSocket(wsUrl);
        activeSocket = ws;

        ws.onopen = () => {
          if (!cancelled) loadNotifications();
        };

        ws.onmessage = (event) => {
          let payload;
          try {
            payload = JSON.parse(event.data);
          } catch {
            return;
          }
          setNotifications((current) => {
            const next = [payload, ...current];
            const unread = next.filter((item) => !item.is_read).length;
            setUnreadCount(unread);
            return next;
          });
        };

        ws.onerror = () => {
          if (!cancelled) reconnectTimer = setTimeout(connect, 2000);
        };

        ws.onclose = () => {
          if (!cancelled) reconnectTimer = setTimeout(connect, 2000);
        };
      } catch {
        if (!cancelled) reconnectTimer = setTimeout(connect, 2000);
      }
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (activeSocket && activeSocket.readyState === WebSocket.OPEN) {
        activeSocket.close(1000, "unmount");
      }
    };
  }, [authed, loadNotifications]);

  const markRead = useCallback(async (notificationId) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === notificationId ? { ...item, is_read: true } : item
      )
    );
    setUnreadCount((current) => Math.max(0, current - 1));
    try {
      await apiClient.patch(`/notifications/${notificationId}/read/`);
    } catch {
      await loadNotifications();
    }
  }, [loadNotifications]);

  const openNotification = useCallback(
    async (notification) => {
      setOpen(false);
      if (!notification.is_read) {
        await markRead(notification.id);
      }
      if (notification.booking_id) {
        navigate(`/bookings/${notification.booking_id}`);
      }
    },
    [markRead, navigate]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      error,
      open,
      setOpen,
      markRead,
      openNotification,
      refreshNotifications: loadNotifications,
    }),
    [error, isLoading, markRead, notifications, open, openNotification, loadNotifications, unreadCount]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  return useContext(NotificationContext);
}
