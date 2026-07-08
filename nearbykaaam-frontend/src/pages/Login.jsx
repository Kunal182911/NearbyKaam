import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import LocalProButton from "../components/LocalProButton.jsx";
import LocalProInput from "../components/LocalProInput.jsx";
import { useAuth } from "../context/AuthContext.jsx";


const initialValues = {
  email: "",
  password: "",
};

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


export default function Login() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectTo = location.state?.from?.pathname ?? "/dashboard";

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "", form: "" }));
  }

  function validate() {
    const nextErrors = {};
    if (!values.email.trim()) {
      nextErrors.email = "Email is required.";
    }
    if (!values.password) {
      nextErrors.password = "Password is required.";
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
      await login(values);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setErrors(mapApiErrors(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="login-page">
      <div className="auth-card login-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Login</h1>
        <p className="auth-intro">
          Continue managing bookings, requests, and local service work.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {errors.form ? <p className="form-error">{errors.form}</p> : null}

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
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={updateField}
            error={errors.password}
          />

          <LocalProButton type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Logging in..." : "Login"}
          </LocalProButton>
        </form>

        <p className="auth-switch">
          New to Nearbykaaam? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </section>
  );
}
