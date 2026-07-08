import { useEffect, useState } from "react";

import { getProviderBookings, updateBookingQuote, updateBookingStatus } from "../api/bookings.js";
import { useToast } from "../context/ToastContext.jsx";
import { useVoiceCall } from "../context/VoiceCallContext.jsx";
import EmptyState from "../components/EmptyState.jsx";
import LocalProButton from "../components/LocalProButton.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";

const NEXT_STATUSES = {
  requested: [
    { label: "Inspection", status: "inspection_requested" },
    { label: "Accept", status: "confirmed" },
  ],
  inspection_requested: [
    { label: "Start inspection", status: "ongoing_inspection" },
    { label: "Send quote", status: "quoted" },
    { label: "Accept", status: "confirmed" },
  ],
  ongoing_inspection: [
    { label: "Send quote", status: "quoted" },
  ],
  quoted: [
    { label: "Accept", status: "confirmed" },
  ],
  confirmed: [
    { label: "Start work", status: "in_progress" },
  ],
  in_progress: [
    { label: "Complete", status: "completed" },
  ],
};

const CANCELLABLE_STATUSES = new Set([
  "requested",
  "inspection_requested",
  "ongoing_inspection",
  "quoted",
  "confirmed",
  "in_progress",
]);

const STATUS_COLUMNS = [
  { key: "requested", title: "Requested" },
  { key: "inspection_requested", title: "Inspection" },
  { key: "ongoing_inspection", title: "In Inspection" },
  { key: "quoted", title: "Quoted" },
  { key: "confirmed", title: "Confirmed" },
  { key: "in_progress", title: "In Progress" },
  { key: "completed", title: "Completed" },
  { key: "cancelled", title: "Cancelled" },
];

export default function ProviderBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quoteBookingId, setQuoteBookingId] = useState(null);
  const [quoteValue, setQuoteValue] = useState("");
  const { startCall } = useVoiceCall();
  const { error: toastError } = useToast();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getProviderBookings()
      .then((data) => {
        if (!cancelled) setBookings(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) {
          const message = err.response?.data?.detail || "Could not load bookings.";
          setError(message);
          toastError(message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [toastError]);

  const handleStatus = async (bookingId, nextStatus) => {
    setError("");
    try {
      const data = await updateBookingStatus(bookingId, nextStatus);
      setBookings((prev) =>
        prev.map((booking) => (booking.id === data.id ? data : booking))
      );
    } catch (err) {
      const message =
        err.response?.data?.status?.[0] ||
        err.response?.data?.detail ||
        "Could not update booking.";
      setError(message);
      toastError(message);
    }
  };

  const handleQuote = async (bookingId) => {
    setError("");
    try {
      const data = await updateBookingQuote(bookingId, quoteValue);
      setBookings((prev) =>
        prev.map((booking) => (booking.id === data.id ? data : booking))
      );
      setQuoteBookingId(null);
      setQuoteValue("");
    } catch (err) {
      const message = err.response?.data?.detail || "Could not save quote.";
      setError(message);
      toastError(message);
    }
  };

  return (
    <div className="provider-bookings-page">
      <div className="page-shell">
        <div className="dashboard-heading">
          <div>
            <h1>Incoming Requests</h1>
            <p>Move bookings through each stage with quick actions.</p>
          </div>
        </div>
        {loading && (
          <div className="kanban-board">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}
        {error && <p className="field-error">{error}</p>}
        {!loading && !error && (
          <>
            {bookings.length === 0 && (
              <EmptyState
                title="No booking requests yet"
                description="Requests will appear here when customers choose you."
              />
            )}
            <div className="kanban-board">
              {STATUS_COLUMNS.map((column) => {
                const columnBookings = bookings.filter((booking) => booking.status === column.key);
                return (
                  <section key={column.key} className="kanban-column">
                    <div className="kanban-column__header">
                      <h2>{column.title}</h2>
                      <span>{columnBookings.length}</span>
                    </div>
                    <div className="kanban-column__body">
                      {columnBookings.length === 0 ? (
                        <div className="kanban-empty">No bookings</div>
                      ) : (
                        columnBookings.map((booking) => {
                          const nextActions = NEXT_STATUSES[booking.status] || [];
                          const canCancel = CANCELLABLE_STATUSES.has(booking.status);
                          return (
                            <div key={booking.id} className="kanban-card">
                              <div className="kanban-card-header">
                                <strong>#{booking.id}</strong>
                                <span className={`status-pill ${booking.status}`}>
                                  {booking.status.replace("_", " ")}
                                </span>
                              </div>
                              <div className="kanban-card-body">
                                <p><span className="kanban-label">Customer</span> {booking.customer_name}</p>
                                <p><span className="kanban-label">Email</span> {booking.customer_email || "Not provided"}</p>
                                <p><span className="kanban-label">Phone</span> {booking.customer_phone_number || "Not provided"}</p>
                                <p><span className="kanban-label">Service</span> {booking.category_name || "General service"}</p>
                                <p><span className="kanban-label">Details</span> {booking.description}</p>
                                <p><span className="kanban-label">When</span> {booking.scheduled_time ? new Date(booking.scheduled_time).toLocaleString() : "Not scheduled"}</p>
                                {booking.quoted_price && (
                                  <p><span className="kanban-label">Quote</span> Rs. {booking.quoted_price}</p>
                                )}
                              </div>
                              <div className="kanban-actions">
                                {nextActions.map((action) => (
                                  <button
                                    key={action.status}
                                    type="button"
                                    className="primary-button"
                                    onClick={() => handleStatus(booking.id, action.status)}
                                  >
                                    {action.label}
                                  </button>
                                ))}
                                {(["requested", "inspection_requested", "ongoing_inspection"].includes(booking.status)) && (
                                  <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => setQuoteBookingId(booking.id)}
                                  >
                                    {booking.quoted_price ? "Update quote" : "Set quote"}
                                  </button>
                                )}
                                {canCancel && (
                                  <button
                                    type="button"
                                    className="danger-button"
                                    onClick={() => handleStatus(booking.id, "cancelled")}
                                  >
                                    Decline
                                  </button>
                                )}
                                <LocalProButton type="button" variant="secondary" className="call-row-button" onClick={(event) => { event.stopPropagation(); startCall(booking.id); }}>
                                  📞 Call
                                </LocalProButton>
                              </div>
                              {quoteBookingId === booking.id && (
                                <div className="quote-form">
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={quoteValue}
                                    onChange={(event) => setQuoteValue(event.target.value)}
                                    placeholder="Enter quote amount"
                                  />
                                  <button
                                    type="button"
                                    className="primary-button"
                                    onClick={() => handleQuote(booking.id)}
                                  >
                                    Save quote
                                  </button>
                                  <button
                                    type="button"
                                    className="text-button"
                                    onClick={() => setQuoteBookingId(null)}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
