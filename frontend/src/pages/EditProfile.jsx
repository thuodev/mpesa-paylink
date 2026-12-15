import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import BackLink from "../components/BackLink.jsx";

export default function EditProfile() {
  const { user, updateProfile } = useAuth();

  const [form, setForm] = useState({
    businessName: user.businessName,
    ownerName: user.ownerName,
    phone: user.phone ?? "",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (event) => {
    setSaved(false);
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    setSubmitting(true);
    try {
      await updateProfile(form);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-narrow">
      <BackLink to="/account">Account</BackLink>
      <h1>Edit profile</h1>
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
        {saved && (
          <div
            className="alert alert-success"
            role="status"
            style={{ marginBottom: "var(--space-4)" }}
          >
            Profile updated.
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
          <span className="hint">
            Shown on your receipts. Leave it empty to remove it.
          </span>
        </div>

        <div className="field">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            className="input"
            id="email"
            value={user.email}
            disabled
            readOnly
          />
          <span className="hint">Your email can't be changed yet.</span>
        </div>

        <button
          className="btn btn-primary btn-block"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}
