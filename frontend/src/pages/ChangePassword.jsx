import { useState } from "react";
import { authApi } from "../api.js";
import BackLink from "../components/BackLink.jsx";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ChangePassword() {
  const [form, setForm] = useState(EMPTY);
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

    // Checked here because the API only ever sees one copy of the new password
    if (form.newPassword !== form.confirmPassword) {
      setError("The new passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setForm(EMPTY);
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
      <h1>Change password</h1>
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
            Password updated.
          </div>
        )}

        <div className="field">
          <label className="label" htmlFor="currentPassword">
            Current password
          </label>
          <input
            className="input"
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={onChange}
            required
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="newPassword">
            New password
          </label>
          <input
            className="input"
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={onChange}
            required
          />
          <span className="hint">At least 8 characters.</span>
        </div>

        <div className="field">
          <label className="label" htmlFor="confirmPassword">
            Confirm new password
          </label>
          <input
            className="input"
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={onChange}
            required
          />
        </div>

        <button
          className="btn btn-primary btn-block"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Updating..." : "Update password"}
        </button>
      </form>
    </div>
  );
}
