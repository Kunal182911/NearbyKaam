import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useVoiceCall } from "../context/VoiceCallContext.jsx";
import EmptyState from "../components/EmptyState.jsx";
import LocalProButton from "../components/LocalProButton.jsx";
import LocalProInput from "../components/LocalProInput.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";
import { buildWebSocketUrl, createWebSocketTicket } from "../api/websocket.js";

function useCurrentUserId() {
  const { user } = useAuth();
  return user?.id ?? null;
}

export default function BookingChatPanel({ bookingId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [socketState, setSocketState] = useState("connecting");
  const [input, setInput] = useState("");
  const [ws, setWs] = useState(null);
  const currentUserId = useCurrentUserId();
  const endRef = useRef(null);
  const retryCountRef = useRef(0);
  const MAX_RETRIES = 3;
  const { startCall } = useVoiceCall();

  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      setLoading(true);
      setError("");
      try {
        const { getBookingMessages } = await import("../api/chat.js");
        const data = await getBookingMessages(bookingId);
        if (!cancelled) {
          setMessages(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.detail || "Could not load messages.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadMessages();
  }, [bookingId]);

  useEffect(() => {
    let socket = null;
    let reconnectTimer = null;

    async function connect() {
      setSocketState("connecting");
      const ticket = await createWebSocketTicket();
      const wsUrl = buildWebSocketUrl(`/ws/chat/${bookingId}/`, { ticket });
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        setSocketState("connected");
        retryCountRef.current = 0;
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.id && payload?.booking_id === Number(bookingId)) {
            setMessages((current) => {
              const exists = current.some((message) => message.id === payload.id);
              return exists ? current : [...current, payload];
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      socket.onerror = () => {
        setSocketState("error");
      };

      socket.onclose = (event) => {
        setSocketState(event.wasClean ? "disconnected" : "error");
        if (retryCountRef.current < MAX_RETRIES) {
          retryCountRef.current += 1;
          reconnectTimer = setTimeout(connect, 1000 * retryCountRef.current);
        }
      };

      setWs(socket);
    }

    connect();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close(1000, "component unmounted");
      }
    };
  }, [bookingId]);

  useEffect(() => {
    if (!isLoading && endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  async function handleSend(event) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ content: trimmed }));
    setInput("");
  }

  return (
    <div className="chat-panel">
      <div className="chat-panel-header">
        <h3>Chat</h3>
        <div className="chat-panel-header-actions">
          <LocalProButton type="button" variant="secondary" className="call-row-button" aria-label="Start voice call" onClick={() => startCall(bookingId)}>
            📞
          </LocalProButton>
          <button type="button" className="text-button" onClick={onClose}>Close</button>
        </div>
      </div>

      <div className="chat-panel-body">
        {isLoading && (
          <div className="loading-skeleton-stack">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}
        {error && <p className="field-error">{error}</p>}

        {!isLoading && !error && (
          <>
            <div className="chat-messages">
              {messages.length === 0 && (
                <EmptyState
                  title="No messages yet"
                  description="Start the conversation with the other party and keep everything in one place."
                  actionLabel="Refresh chat"
                  onAction={() => window.location.reload()}
                />
              )}
              {messages.map((message) => {
                const isMine = message.sender_id === currentUserId;
                return (
                  <div
                    key={message.id}
                    className={`chat-bubble-wrapper ${isMine ? "mine" : "theirs"}`}
                  >
                    <div className="chat-bubble">
                      <p>{message.content}</p>
                      <time>{formatChatTime(message.created_at)}</time>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form className="chat-input-bar" onSubmit={handleSend}>
              {socketState !== "connected" && (
                <span className="chat-status-text">
                  {socketState === "connecting" && "Connecting..."}
                  {socketState === "error" && "Connection issue."}
                  {socketState === "disconnected" && "Disconnected."}
                </span>
              )}
              <LocalProInput
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type a message"
                disabled={socketState !== "connected"}
                className="chat-input-field"
              />
              <button type="submit" className="primary-button" disabled={socketState !== "connected" || !input.trim()}>
                Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function formatChatTime(value) {
  if (!value) return "";
  try {
    const date = new Date(value);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}
