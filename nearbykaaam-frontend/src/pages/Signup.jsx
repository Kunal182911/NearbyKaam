import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import LocalProInput from "../components/LocalProInput.jsx";
import { useAuth } from "../context/AuthContext.jsx";


const initialValues = {
  full_name: "",
  email: "",
  phone_number: "",
  password: "",
  role: "customer",
};

const roles = [
  {
    value: "customer",
    label: "Customer",
    description: "Find trusted help nearby for home and local tasks.",
  },
  {
    value: "provider",
    label: "Provider",
    description: "Offer your services and manage requests in one place.",
  },
];

function mapApiErrors(error) {
  const data = error.response?.data;
  const nextErrors = {};

  if (!data) {
    return { form: "Unable to reach the server. Please try again." };
  }

  Object.entries(data).forEach(([key, value]) => {
    const message = Array.isArray(value) ? value.join(" ") : value;
    nextErrors[key === "detail" ? "form" : key] = message;
  });

  return nextErrors;
}


export default function Signup() {
  const { isAuthenticated, signup } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "", form: "" }));
  }

  function chooseRole(role) {
    setValues((current) => ({ ...current, role }));
    setErrors((current) => ({ ...current, role: "", form: "" }));
  }

  function validate() {
    const nextErrors = {};
    if (!values.full_name.trim()) {
      nextErrors.full_name = "Full name is required.";
    }
    if (!values.email.trim()) {
      nextErrors.email = "Email is required.";
    }
    if (!values.password) {
      nextErrors.password = "Password is required.";
    } else if (values.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }
    if (!["customer", "provider"].includes(values.role)) {
      nextErrors.role = "Choose customer or provider.";
    }
    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signup(values);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrors(mapApiErrors(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="signup-page">
      <div className="signup-pitch">
        <p className="eyebrow">Start local</p>
        <h1>Nearby services, clearer before booking.</h1>
        <p>
          Nearbykaaam connects customers and providers with a booking flow built
          around trust, simple profiles, and live inspection calls before work begins.
        </p>
        <div className="signup-graphic" aria-hidden="true">
          <div className="graphic-map">
            <span className="map-pin pin-one" />
            <span className="map-pin pin-two" />
            <span className="map-pin pin-three" />
            <div className="video-tile">
              <span />
              <strong>Live inspection</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-card signup-card">
        <p className="eyebrow">Create account</p>
        <h2>Join Nearbykaaam</h2>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {errors.form ? <p className="form-error">{errors.form}</p> : null}

          <LocalProInput
            label="Full name"
            name="full_name"
            type="text"
            autoComplete="name"
            value={values.full_name}
            onChange={updateField}
            error={errors.full_name}
          />

          <LocalProInput
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={updateField}
            error={errors.email}
          />

          <LocalProInput
            label="Phone number"
            name="phone_number"
            type="tel"
            autoComplete="tel"
            value={values.phone_number}
            onChange={updateField}
            error={errors.phone_number}
          />

          <LocalProInput
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={updateField}
            error={errors.password}
          />

          <fieldset className="role-picker">
            <legend>I am joining as</legend>
            <div className="role-options">
              {roles.map((role) => (
                <button
                  className={values.role === role.value ? "role-card selected" : "role-card"}
                  key={role.value}
                  type="button"
                  onClick={() => chooseRole(role.value)}
                >
                  <strong>{role.label}</strong>
                  <span>{role.description}</span>
                </button>
              ))}
            </div>
            {errors.role ? <small>{errors.role}</small> : null}
          </fieldset>

          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </section>
  );
}
