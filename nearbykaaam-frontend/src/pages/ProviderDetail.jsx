import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { getProvider, getProviderReviews } from "../api/marketplace.js";
import { useAuth } from "../context/AuthContext.jsx";
import EmptyState from "../components/EmptyState.jsx";
import LocalProBadge from "../components/LocalProBadge.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";
import StarRating from "../components/StarRating.jsx";

const tabs = [
  { id: "about", label: "About" },
  { id: "reviews", label: "Reviews" },
];

export default function ProviderDetail() {
  const { providerId } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [provider, setProvider] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("about");
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [reviews, setReviews] = useState([]);

  function handleRequestService() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location }, replace: false });
      return;
    }
    if (user?.role === "provider") {
      navigate("/dashboard", { replace: true });
      return;
    }
    setShowBookingForm(true);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getProvider(providerId)
      .then((data) => {
        if (!cancelled) setProvider(data);
      })
      .catch(() => {
        if (!cancelled) setError("Provider not found.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    getProviderReviews(providerId)
      .then((data) => {
        if (!cancelled) setReviews(Array.isArray(data?.results) ? data.results : []);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      });

    return () => {
      cancelled = true;
    };
  }, [providerId]);

  return (
    <div className="provider-detail-page">
      <div className="page-shell">
        {isLoading && <SkeletonCard />}
        {error && <p className="field-error">{error}</p>}

        {!isLoading && provider && (
          <>
            <div className="provider-header-card">
              <div className="provider-hero">
                <div className="provider-photo-lg">
                  {provider.profile_photo_url ? (
                    <img src={provider.profile_photo_url} alt="" />
                  ) : (
                    <span>{provider.full_name?.slice(0, 1) ?? "P"}</span>
                  )}
                </div>

                <div className="provider-identity">
                  <div className="provider-identity-top">
                    <div>
                      <h1>{provider.full_name}</h1>
                      <p className="provider-location">{provider.service_area || "Service area not set"}</p>
                    </div>
                    <LocalProBadge status={provider.is_verified_pro ? "success" : "warning"}>
                      {provider.is_verified_pro ? "Verified Pro" : "Pending Review"}
                    </LocalProBadge>
                  </div>

                  <div className="provider-meta-row">
                    <span className="provider-stat">{Number(provider.avg_rating).toFixed(1)} ★</span>
                    <span className="provider-stat">Rs. {provider.hourly_rate}/hr</span>
                    <span className="provider-stat">{provider.experience_years} yrs</span>
                  </div>

                  <div className="category-tags">
                    {(provider.categories ?? []).map((category) => (
                      <LocalProBadge key={category.id} status="neutral">
                        {category.name}
                      </LocalProBadge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="provider-detail-layout">
              <div className="provider-main">
                <div className="provider-tabs" role="tablist">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      className={activeTab === tab.id ? "tab-active" : ""}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === "about" && (
                  <section className="provider-about" aria-label="About">
                    <h2>About</h2>
                    <p className="provider-about-copy">{provider.bio || "No bio provided yet."}</p>
                  </section>
                )}

                {activeTab === "reviews" && (
                  <section className="provider-reviews" aria-label="Reviews">
                    <h2>Reviews</h2>
                    {reviews.length === 0 && (
                      <EmptyState
                        title="No reviews yet"
                        description="Be the first to share feedback for this provider."
                        actionLabel="Browse providers"
                        onAction={() => { window.location.href = "/providers"; }}
                      />
                    )}
                    <div className="review-cards">
                      {reviews.map((review) => (
                        <div key={review.id} className="review-card">
                          <div className="review-card-header">
                            <strong>{review.customer_name}</strong>
                            <StarRating value={review.rating} readonly />
                          </div>
                          {review.comment && <p>{review.comment}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <aside className="provider-sidebar">
                <div className="info-card">
                  <h3>Profile summary</h3>
                  <ul>
                    <li>
                      <span>Rating</span>
                      <strong>{Number(provider.avg_rating).toFixed(1)}</strong>
                    </li>
                    <li>
                      <span>Hourly rate</span>
                      <strong>Rs. {provider.hourly_rate}/hr</strong>
                    </li>
                    <li>
                      <span>Experience</span>
                      <strong>{provider.experience_years} years</strong>
                    </li>
                    <li>
                      <span>Service area</span>
                      <strong>{provider.service_area || "Not provided"}</strong>
                    </li>
                    <li>
                      <span>Verified pro</span>
                      <strong>{provider.is_verified_pro ? "Yes" : "No"}</strong>
                    </li>
                  </ul>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>

      <div className="provider-request-cta">
        <button
          type="button"
          className="primary-button"
          onClick={handleRequestService}
        >
          Request Service
        </button>
      </div>

      {showBookingForm && (
        <BookingRequestForm
          provider={provider}
          onClose={() => setShowBookingForm(false)}
        />
      )}
    </div>
  );
}

function BookingRequestForm({ provider, onClose }) {
  const [form, setForm] = useState({
    description: "",
    scheduled_at: "",
    category_id: "",
  });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be under 5MB.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const payload = new FormData();
    payload.set("provider_id", String(provider.user_id ?? provider.id));
    payload.set("description", form.description);
    if (form.category_id) payload.set("category_id", form.category_id);
    if (form.scheduled_at) payload.set("scheduled_time", form.scheduled_at);
    if (photo) payload.set("photo", photo);

    try {
      const { createBooking } = await import("../api/bookings.js");
      await createBooking(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not create booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="booking-form-modal" onClick={(event) => event.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2>Request service</h2>
          <button type="button" className="text-button" onClick={onClose}>Close</button>
        </div>

        {error && <p className="form-error">{error}</p>}

        <label className="form-field">
          <span>Job description</span>
          <textarea
            rows={4}
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            required
          />
        </label>

        <label className="form-field">
          <span>Category</span>
          <select
            value={form.category_id}
            onChange={(event) => setForm((current) => ({ ...current, category_id: event.target.value }))}
          >
            <option value="">General</option>
            {provider?.categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>Scheduled time</span>
          <input
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(event) => setForm((current) => ({ ...current, scheduled_at: event.target.value }))}
          />
        </label>

        <label className="form-field">
          <span>Problem photo (optional)</span>
          <input type="file" accept="image/*" onChange={handleFileChange} />
          {photoPreview && (
            <div className="upload-preview">
              <img src={photoPreview} alt="Upload preview" />
            </div>
          )}
        </label>

        <div className="modal-actions">
          <button type="button" className="text-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Send request"}
          </button>
        </div>
      </form>
    </div>
  );
}
