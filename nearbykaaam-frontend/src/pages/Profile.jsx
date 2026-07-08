import { useEffect, useState } from "react";

import { getMyProviderProfile, updateMyProviderProfile, getCategories } from "../api/marketplace.js";
import { updateCurrentUser } from "../api/auth.js";
import LocalProInput from "../components/LocalProInput.jsx";
import LocalProTextarea from "../components/LocalProTextarea.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function getInitial(name = "") {
  return name.trim().slice(0, 1).toUpperCase() || "U";
}

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [photo, setPhoto] = useState(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [isAccountEditOpen, setAccountEditOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({
    full_name: user?.full_name ?? "",
    email: user?.email ?? "",
    phone_number: user?.phone_number ?? "",
  });
  const [accountErrors, setAccountErrors] = useState({});
  const [accountSubmitting, setAccountSubmitting] = useState(false);
  const [isProviderEditOpen, setProviderEditOpen] = useState(false);
  const [providerForm, setProviderForm] = useState({
    experience_years: 0,
    hourly_rate: 0,
    service_area: "",
    bio: "",
    selectedCategory: "",
    customCategory: "",
  });
  const [providerFormErrors, setProviderFormErrors] = useState({});
  const [providerFormSubmitting, setProviderFormSubmitting] = useState(false);
  const [availableCategories, setAvailableCategories] = useState([]);
  const isProvider = user?.role === "provider";
  const serviceCategoryLabel = profile?.categories?.length
    ? profile.categories.map((category) => category.name).join(", ")
    : "Not selected";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setSuccess("");
    setPhoto(null);

    if (!isProvider) {
      setProfile(null);
      setPhotoPreview("");
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    getMyProviderProfile()
      .then((data) => {
        if (!cancelled) {
          setProfile(data);
          setPhotoPreview(data.profile_photo_url || "");
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load profile.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isProvider]);

  useEffect(() => {
    if (!isProvider) return;
    getCategories()
      .then((data) => {
        setAvailableCategories(data);
      })
      .catch(() => {
        setAvailableCategories([]);
      });
  }, [isProvider]);

  useEffect(() => {
    setAccountForm({
      full_name: user?.full_name ?? "",
      email: user?.email ?? "",
      phone_number: user?.phone_number ?? "",
    });
  }, [user]);

  useEffect(() => {
    if (!profile) return;
    const firstCategory = profile.categories?.[0];
    setProviderForm((current) => ({
      ...current,
      experience_years: profile.experience_years ?? 0,
      hourly_rate: profile.hourly_rate ?? 0,
      service_area: profile.service_area ?? "",
      bio: profile.bio ?? "",
      selectedCategory: firstCategory?.id ?? "",
      customCategory: "",
    }));
  }, [profile]);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleAccountInputChange(event) {
    const { name, value } = event.target;
    setAccountForm((current) => ({
      ...current,
      [name]: value,
    }));
    setAccountErrors((current) => ({
      ...current,
      [name]: "",
    }));
  }

  function validatePhoneNumber(value) {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "Phone number is required.";
    if (!/^\d{10}$/.test(digits)) return "Phone number must be exactly 10 digits.";
    return null;
  }

  async function handleAccountSubmit(event) {
    event.preventDefault();
    setAccountSubmitting(true);
    setError("");
    setSuccess("");

    const errors = {};
    if (!accountForm.full_name.trim()) {
      errors.full_name = "Full name is required.";
    }
    if (!accountForm.email.trim()) {
      errors.email = "Email is required.";
    }
    const phoneError = validatePhoneNumber(accountForm.phone_number);
    if (phoneError) {
      errors.phone_number = phoneError;
    }

    if (Object.keys(errors).length > 0) {
      setAccountErrors(errors);
      setAccountSubmitting(false);
      return;
    }

    try {
      const data = await updateCurrentUser(accountForm);
      await refreshUser();
      setSuccess("Profile updated.");
      setAccountEditOpen(false);
      setAccountErrors({});
      setError("");
      setAccountForm((current) => ({
        ...current,
        full_name: data.user.full_name,
        email: data.user.email,
        phone_number: data.user.phone_number,
      }));
    } catch (err) {
      const backendError =
        err.response?.data?.detail ||
        err.response?.data?.phone_number?.[0] ||
        err.response?.data?.email?.[0] ||
        err.response?.data?.full_name?.[0];
      setError(
        backendError?.toLowerCase().includes("authentication")
          ? "Please login again to save profile changes."
          : backendError || "Could not update profile."
      );
    } finally {
      setAccountSubmitting(false);
    }
  }

  function handleCategoryChange(event) {
    const value = event.target.value;
    setProviderForm((current) => ({
      ...current,
      selectedCategory: value,
      customCategory: value === "other" ? current.customCategory : "",
    }));
  }

  function handleProviderInputChange(event) {
    const { name, value } = event.target;
    setProviderForm((current) => ({
      ...current,
      [name]: value,
    }));
    setProviderFormErrors((current) => ({
      ...current,
      [name]: "",
    }));
  }

  async function handleProviderSubmit(event) {
    event.preventDefault();
    setProviderFormSubmitting(true);
    setError("");
    setSuccess("");

    const formData = new FormData();
    formData.set("experience_years", providerForm.experience_years);
    formData.set("hourly_rate", providerForm.hourly_rate);
    formData.set("bio", providerForm.bio);
    formData.set("service_area", providerForm.service_area);
    
    if (providerForm.selectedCategory === "other" && providerForm.customCategory.trim()) {
      formData.set("custom_category", providerForm.customCategory);
    } else if (providerForm.selectedCategory) {
      formData.append("categories", providerForm.selectedCategory);
    }
    
    if (photo) formData.set("profile_photo", photo);

    try {
      const data = await updateMyProviderProfile(formData);
      setProfile(data);
      setPhotoPreview(data.profile_photo_url || photoPreview);
      setPhoto(null);
      setSuccess("Profile updated.");
      setProviderEditOpen(false);
      setProviderFormErrors({});
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        detail?.toLowerCase().includes("authentication")
          ? "Please login again to save profile changes."
          : detail || "Could not update profile."
      );
    } finally {
      setProviderFormSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="profile-page">
        <div className="page-shell">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="page-shell">
        <div className="profile-header">
          <h1>Profile</h1>
          <p>{isProvider ? "Manage your account and professional profile." : "Manage your account information."}</p>
        </div>

        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}

        <section className="profile-settings-card" aria-labelledby="account-info-heading">
          <div className="profile-card-header">
            <div>
              <p className="eyebrow">Profile</p>
              <h2 id="account-info-heading">Account Information</h2>
            </div>
            <button type="button" className="secondary-button" onClick={() => setAccountEditOpen(true)}>
              Edit
            </button>
          </div>

          <div className="account-profile-layout">
            <div className="profile-photo-preview">
              {!isProvider && user?.profile_photo_url ? (
                <img src={user.profile_photo_url} alt="Profile preview" />
              ) : isProvider && photoPreview ? (
                <img src={photoPreview} alt="Profile preview" />
              ) : (
                <span>{getInitial(user?.full_name)}</span>
              )}
            </div>

            <div className="settings-grid account-settings-grid">
              <LocalProInput
                label="Full Name"
                type="text"
                value={user?.full_name ?? ""}
                readOnly
                className="settings-field"
              />

              <LocalProInput
                label="Email Address"
                type="email"
                value={user?.email ?? ""}
                readOnly
                className="settings-field"
              />

              <LocalProInput
                label="Phone Number"
                type="tel"
                value={user?.phone_number ?? ""}
                readOnly
                className="settings-field"
              />

              <div className="profile-password-action">
                <span>Change Password</span>
                <button type="button" className="secondary-button" disabled>
                  Change Password
                </button>
              </div>
            </div>
          </div>
        </section>

        {isProvider && (
          <section className="profile-settings-card" aria-labelledby="professional-profile-heading">
            <div className="profile-card-header">
              <div>
                <p className="eyebrow">Provider</p>
                <h2 id="professional-profile-heading">Professional Profile</h2>
              </div>
              <button type="button" className="secondary-button" onClick={() => setProviderEditOpen(true)}>
                Edit
              </button>
            </div>

            <div className="settings-photo-card">
              <div className="settings-photo">
                <div className="profile-photo-preview profile-photo-preview--sm">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Profile preview" />
                  ) : (
                    <span>{getInitial(user?.full_name)}</span>
                  )}
                </div>
                <div className="settings-upload-copy">
                  <div>
                    <h3>Profile Photo</h3>
                    <p>Use a clear headshot that matches your professional brand.</p>
                  </div>
                  <p className="settings-readonly-note">Profile photo and professional data can be updated in the edit dialog.</p>
                </div>
              </div>
            </div>

            <div className="settings-grid">
              <LocalProInput
                label="Service Category"
                type="text"
                value={serviceCategoryLabel}
                readOnly
                className="settings-field settings-field--full"
              />

              <LocalProInput
                label="Experience (Years)"
                type="text"
                value={profile?.experience_years ?? "0"}
                readOnly
                className="settings-field"
              />

              <LocalProInput
                label="Hourly Rate"
                type="text"
                value={profile?.hourly_rate ? String(profile.hourly_rate) : "0"}
                readOnly
                className="settings-field"
              />

              <LocalProInput
                label="Service Area / City"
                type="text"
                value={profile?.service_area ?? ""}
                readOnly
                className="settings-field settings-field--full"
              />
            </div>

            <LocalProTextarea
              label="About / Bio"
              value={profile?.bio ?? ""}
              readOnly
              rows={5}
              className="settings-field settings-field--full"
            />
          </section>
        )}

        {isAccountEditOpen && (
          <div className="modal-backdrop" onClick={() => setAccountEditOpen(false)}>
            <form
              className="booking-form-modal"
              onClick={(event) => event.stopPropagation()}
              onSubmit={handleAccountSubmit}
            >
              <div className="modal-header">
                <h2>Edit account information</h2>
                <button type="button" className="text-button" onClick={() => setAccountEditOpen(false)}>
                  Close
                </button>
              </div>

              <LocalProInput
                label="Full Name"
                name="full_name"
                type="text"
                value={accountForm.full_name}
                onChange={handleAccountInputChange}
                error={accountErrors.full_name}
              />
              <LocalProInput
                label="Email Address"
                name="email"
                type="email"
                value={accountForm.email}
                onChange={handleAccountInputChange}
                error={accountErrors.email}
              />
              <LocalProInput
                label="Phone Number"
                name="phone_number"
                type="tel"
                value={accountForm.phone_number}
                onChange={handleAccountInputChange}
                error={accountErrors.phone_number}
              />

              <div className="modal-actions">
                <button type="button" className="text-button" onClick={() => setAccountEditOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={accountSubmitting}>
                  {accountSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}

        {isProviderEditOpen && (
          <div className="modal-backdrop" onClick={() => setProviderEditOpen(false)}>
            <form
              className="booking-form-modal"
              onClick={(event) => event.stopPropagation()}
              onSubmit={handleProviderSubmit}
            >
              <div className="modal-header">
                <h2>Edit professional profile</h2>
                <button type="button" className="text-button" onClick={() => setProviderEditOpen(false)}>
                  Close
                </button>
              </div>

              <LocalProInput
                label="Profile Photo"
                type="text"
                value={photo ? photo.name : photoPreview ? "Current photo selected" : "No photo selected"}
                readOnly
                className="settings-field settings-field--full"
              />
              <label className="localpro-field settings-field settings-field--full">
                <span>Upload new photo</span>
                <input type="file" accept="image/jpeg,image/png" onChange={handleFileChange} />
              </label>

              <label className="localpro-field settings-field settings-field--full">
                <span>Service Category</span>
                <select
                  value={providerForm.selectedCategory}
                  onChange={handleCategoryChange}
                  className="localpro-select"
                >
                  <option value="">Select a category</option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                  <option value="other">Other (Write your own)</option>
                </select>
              </label>

              {providerForm.selectedCategory === "other" && (
                <LocalProInput
                  label="Enter Custom Category"
                  name="customCategory"
                  type="text"
                  value={providerForm.customCategory}
                  onChange={(e) =>
                    setProviderForm((current) => ({
                      ...current,
                      customCategory: e.target.value,
                    }))
                  }
                  placeholder="E.g., Plumbing, Electrical, etc."
                  className="settings-field settings-field--full"
                />
              )}

              <LocalProInput
                label="Experience (Years)"
                name="experience_years"
                type="number"
                min="0"
                max="80"
                value={providerForm.experience_years}
                onChange={handleProviderInputChange}
                error={providerFormErrors.experience_years}
                className="settings-field"
              />
              <LocalProInput
                label="Hourly Rate"
                name="hourly_rate"
                type="number"
                min="0"
                step="0.01"
                value={providerForm.hourly_rate}
                onChange={handleProviderInputChange}
                error={providerFormErrors.hourly_rate}
                className="settings-field"
              />
              <LocalProInput
                label="Service Area / City"
                name="service_area"
                type="text"
                value={providerForm.service_area}
                onChange={handleProviderInputChange}
                error={providerFormErrors.service_area}
                className="settings-field settings-field--full"
              />
              <LocalProTextarea
                label="About / Bio"
                name="bio"
                rows={5}
                value={providerForm.bio}
                onChange={handleProviderInputChange}
                error={providerFormErrors.bio}
                className="settings-field settings-field--full"
              />

              <div className="modal-actions">
                <button type="button" className="text-button" onClick={() => setProviderEditOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={providerFormSubmitting}>
                  {providerFormSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
