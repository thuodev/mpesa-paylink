import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import PasswordInput from "../components/PasswordInput.jsx";

const EMPTY = {
  businessName: "",
  ownerName: "",
  email: "",
  phone: "",
  password: "",
};

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const onChange = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    // The phone is optional: leave it out entirely when blank, because the API
    // validates a phone that is present
    const details = { ...form };
    if (!details.phone.trim()) delete details.phone;

    try {
      await register(details);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="card card-plain auth-card">
        <div className="wordmark">Paylink</div>
        <h1>Create your account</h1>
        <hr className="accent-rule" />

        <form onSubmit={onSubmit} noValidate>
          {error && (
            <div
              className="alert alert-error"
              role="alert"
              style={{ marginBottom: "var(--space-4)" }}
            >
              {error}
            </div>
          )}

          <div className="field">
            <label className="label" htmlFor="businessName">
              Business name
            </label>
            <input
              className="input"
              id="businessName"
              name="businessName"
              autoComplete="organization"
              value={form.businessName}
              onChange={onChange}
              required
            />
            <span className="hint">
              Shown to your clients on payment pages and receipts.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="ownerName">
              Your name
            </label>
            <input
              className="input"
              id="ownerName"
              name="ownerName"
              autoComplete="name"
              value={form.ownerName}
              onChange={onChange}
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              className="input"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={onChange}
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="phone">
              Phone <span className="muted">(optional)</span>
            </label>
            <input
              className="input"
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0712 345 678"
              value={form.phone}
              onChange={onChange}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="password">
              Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              value={form.password}
              onChange={onChange}
              required
            />
            <span className="hint">At least 8 characters.</span>
          </div>

          <button
            className="btn btn-primary btn-block"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
