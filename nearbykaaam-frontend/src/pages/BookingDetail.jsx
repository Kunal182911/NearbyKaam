import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { getBooking, updateBookingQuote, updateBookingStatus } from "../api/bookings.js";
import { useAuth } from "../context/AuthContext.jsx";
import BookingChatPanel from "./BookingChatPanel.jsx";
import ReviewModal from "./ReviewModal.jsx";
import { useVoiceCall } from "../context/VoiceCallContext.jsx";
import EmptyState from "../components/EmptyState.jsx";
import LocalProBadge from "../components/LocalProBadge.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";

const STEPS = [
  { id: "requested", label: "Requested" },
  { id: "inspection_requested", label: "Inspection" },
  { id: "ongoing_inspection", label: "In progress" },
  { id: "quoted", label: "Quoted" },
  { id: "confirmed", label: "Confirmed" },
  { id: "in_progress", label: "In progress" },
  { id: "completed", label: "Completed" },
];

export default function BookingDetail() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const { startCall } = useVoiceCall();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quoteValue, setQuoteValue] = useState("");
  const [quoteForm, setQuoteForm] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const isCustomer = booking?.customer === user?.id;
  const isProvider = booking?.provider === user?.id;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getBooking(bookingId)
      .then((data) => {
        if (!cancelled) {
          setBooking(data);
          setQuoteValue(data.quoted_price ?? "");
          setShowReviewModal(data.status === "completed" && !data.has_review);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Booking not found.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  const currentStepIndex = STEPS.findIndex((step) => step.id === booking?.status);
  const isCancelled = booking?.status === "cancelled";

  async function handleStatus(nextStatus) {
    setError("");
    try {
      const data = await updateBookingStatus(bookingId, nextStatus);
      setBooking(data);
    } catch (err) {
      const message =
        err.response?.data?.status?.[0] ||
        err.response?.data?.detail ||
        "Could not update booking.";
      setError(message);
    }
  }

  async function handleQuote(event) {
    event.preventDefault();
    setError("");
    try {
      const data = await updateBookingQuote(bookingId, quoteValue);
      setBooking(data);
      setQuoteForm(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save quote.");
    }
  }

  if (loading) {
    return (
      <div className="booking-detail-page">
        <div className="page-shell">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="booking-detail-page">
        <div className="page-shell">
          <EmptyState title="Booking not found" description={error || "This booking may have been removed or you do not have access to it."} />
        </div>
      </div>
    );
  }

  return (
    <div className="booking-detail-page">
      <div className="page-shell">
        <div className="booking-stepper" aria-label="Booking status pipeline">
          {isCancelled ? (
            <div className="stepper-cancelled">
              <span>This booking has been cancelled.</span>
            </div>
          ) : (
            <ol className="stepper-track">
              {STEPS.map((step, index) => {
                const isCompleted = index < currentStepIndex || booking.status === "completed";
                const isCurrent = step.id === booking.status;
                const state = isCompleted
                  ? "completed"
                  : isCurrent
                    ? "current"
                    : "upcoming";
                return (
                  <li key={step.id} className={`stepper-item ${state}`}>
                    <span className="stepper-marker">{index + 1}</span>
                    <span className="stepper-label">{step.label}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="booking-info-grid">
          <div className="booking-main">
            <div className="booking-hero-card">
              <div className="booking-hero-card__top">
                <div>
                  <p className="booking-hero-card__eyebrow">Booking overview</p>
                  <h1>Booking #{booking.id}</h1>
                </div>
                <LocalProBadge status={booking.status === "completed" ? "success" : booking.status === "cancelled" ? "error" : "neutral"}>
                  {booking.status.replace("_", " ")}
                </LocalProBadge>
              </div>
              <div className="booking-hero-card__meta">
                <span>{booking.category_name || "General service"}</span>
                <span>{booking.scheduled_time ? new Date(booking.scheduled_time).toLocaleString() : "Not scheduled"}</span>
              </div>
            </div>

            <div className="info-card">
              <h3>Details</h3>
              <ul>
                <li>
                  <span>Customer</span>
                  <strong>{booking.customer_name}</strong>
                </li>
                <li>
                  <span>Provider</span>
                  <strong>{booking.provider_name}</strong>
                </li>
                <li>
                  <span>Service</span>
                  <strong>{booking.category_name || "General service"}</strong>
                </li>
                <li>
                  <span>Status</span>
                  <strong>{booking.status.replace("_", " ")}</strong>
                </li>
                <li>
                  <span>Scheduled</span>
                  <strong>
                    {booking.scheduled_time
                      ? new Date(booking.scheduled_time).toLocaleString()
                      : "Not scheduled"}
                  </strong>
                </li>
                <li>
                  <span>Quote</span>
                  <strong>
                    {booking.quoted_price ? `Rs. ${booking.quoted_price}` : "Not yet quoted"}
                  </strong>
                </li>
              </ul>
            </div>
            {booking.description && (
              <div className="info-card">
                <h3>Description</h3>
                <p>{booking.description}</p>
              </div>
            )}
            {booking.photo_url && (
              <div className="info-card">
                <h3>Problem photo</h3>
                <img className="booking-photo" src={booking.photo_url} alt="Booking photo" />
              </div>
            )}
          </div>

          <aside className="booking-sidebar">
            <button type="button" className="secondary-button chat-toggle" onClick={() => setChatOpen((open) => !open)}>
              {chatOpen ? "Close chat" : "Open chat"}
            </button>
            <button type="button" className="secondary-button chat-toggle" onClick={() => startCall(bookingId)}>
              📞 Voice call
            </button>
            {isProvider && !quoteForm && (
              <div className="info-card">
                <h3>Provider actions</h3>
                <div className="booking-actions-stack">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => handleStatus("confirmed")}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleStatus("inspection_requested")}
                  >
                    Request inspection
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => handleStatus("cancelled")}
                  >
                    Decline
                  </button>
                  {["requested", "inspection_requested", "ongoing_inspection"].includes(
                    booking.status
                  ) && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setQuoteForm(true)}
                    >
                      Set quote
                    </button>
                  )}
                  {booking.status === "confirmed" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => handleStatus("in_progress")}
                    >
                      Start work
                    </button>
                  )}
                  {booking.status === "in_progress" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => handleStatus("completed")}
                    >
                      Mark complete
                    </button>
                  )}
                </div>
              </div>
            )}
            {isProvider && quoteForm && (
              <div className="info-card">
                <h3>Send quote</h3>
                <form onSubmit={handleQuote}>
                  <label className="form-field">
                    <span>Quote amount (Rs.)</span>
                    <input
                      type="number"
                      step="0.01"
                      value={quoteValue}
                      onChange={(event) => setQuoteValue(event.target.value)}
                    />
                  </label>
                  <div className="booking-actions-stack">
                    <button type="submit" className="primary-button">
                      Save quote
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setQuoteForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
            {isCustomer && !isCancelled && (
              <div className="info-card">
                <h3>Your options</h3>
                <div className="booking-actions-stack">
                  {booking.status === "quoted" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => handleStatus("confirmed")}
                    >
                      Accept quote
                    </button>
                  )}
                  {["requested", "inspection_requested", "ongoing_inspection", "quoted", "confirmed"].includes(
                    booking.status
                  ) && (
                    <button
                      type="button"
                      className="danger-button"
                      onClick={() => handleStatus("cancelled")}
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {chatOpen && <BookingChatPanel bookingId={bookingId} onClose={() => setChatOpen(false)} />}
      {showReviewModal && (
        <ReviewModal booking={booking} onClose={() => setShowReviewModal(false)} />
      )}
    </div>
  );
}
