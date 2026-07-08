import { useState } from "react";

import StarRating from "../components/StarRating.jsx";
import LocalProTextarea from "../components/LocalProTextarea.jsx";
import { createBookingReview } from "../api/reviews.js";

export default function ReviewModal({ booking, onClose }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!rating) {
      setError("Please select a rating.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await createBookingReview(booking.id, { rating, comment });
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="booking-form-modal" onClick={(event) => event.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2>Leave a review</h2>
          <button type="button" className="text-button" onClick={onClose}>Close</button>
        </div>

        {error && <p className="form-error">{error}</p>}

        <label className="form-field">
          <span>Rating</span>
          <StarRating value={rating} onChange={setRating} />
        </label>

        <LocalProTextarea
          label="Comment"
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Share your experience..."
        />

        <div className="modal-actions">
          <button type="button" className="text-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button" disabled={isSubmitting || !rating}>
            {isSubmitting ? "Submitting..." : "Submit review"}
          </button>
        </div>
      </form>
    </div>
  );
}
