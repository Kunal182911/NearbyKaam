import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { getBookings } from "../api/bookings.js";
import { useToast } from "../context/ToastContext.jsx";
import { useVoiceCall } from "../context/VoiceCallContext.jsx";
import EmptyState from "../components/EmptyState.jsx";
import LocalProBadge from "../components/LocalProBadge.jsx";
import LocalProButton from "../components/LocalProButton.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";

const STATUS_BADGE = {
  requested: "warning",
  inspection_requested: "warning",
  ongoing_inspection: "warning",
  quoted: "neutral",
  confirmed: "success",
  in_progress: "neutral",
  completed: "success",
  cancelled: "error",
};

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { startCall } = useVoiceCall();
  const { error: toastError } = useToast();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getBookings()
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

  return (
    <div className="my-bookings-page">
      <div className="page-shell">
        <div className="dashboard-heading">
          <div>
            <h1>My Bookings</h1>
            <p>Track your active requests and service history in one place.</p>
          </div>
        </div>

        {loading && (
          <div className="booking-rows">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}
        {error && <p className="field-error">{error}</p>}
        {!loading && !error && (
          <>
            {bookings.length === 0 && (
              <EmptyState
                title="No bookings yet"
                description="Browse verified pros nearby to request a service."
                actionLabel="Browse providers"
                onAction={() => { window.location.href = "/providers"; }}
              />
            )}
            <div className="booking-rows">
              {bookings.map((booking) => (
                <Link
                  key={booking.id}
                  to={`/bookings/${booking.id}`}
                  className="booking-row-card"
                >
                  <div className="booking-row-card__main">
                    <div className="booking-row-card__provider">
                      <div className="booking-row-card__avatar">
                        {booking.provider_photo_url ? (
                          <img src={booking.provider_photo_url} alt="" />
                        ) : (
                          <span>{booking.provider_name?.slice(0, 1) ?? "P"}</span>
                        )}
                      </div>
                      <div>
                        <strong>{booking.provider_name || `Provider #${booking.id}`}</strong>
                        <p>{booking.service_category_name || "General"}</p>
                      </div>
                    </div>

                    <div className="booking-row-card__meta">
                      <LocalProBadge status={STATUS_BADGE[booking.status] || "neutral"}>
                        {booking.status}
                      </LocalProBadge>
                      <span className="booking-row-card__date">
                        {booking.scheduled_at ? new Date(booking.scheduled_at).toLocaleString() : "Pending schedule"}
                      </span>
                    </div>
                  </div>

                  <div className="booking-row-card__footer">
                    <span className="booking-row-card__address">{booking.address || "Address not provided"}</span>
                    <LocalProButton
                      type="button"
                      variant="secondary"
                      className="call-row-button"
                      onClick={(event) => { event.preventDefault(); startCall(booking.id); }}
                    >
                      📞 Call
                    </LocalProButton>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}