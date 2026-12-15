import { useState } from "react";
import { Link } from "react-router-dom";
import { linksApi } from "../api.js";
import CopyButton from "../components/CopyButton.jsx";
import { formatKes, payUrl, toInternationalPhone } from "../utils/format.js";

const EMPTY = {
  title: "",
  description: "",
  amount: "",
  clientName: "",
  clientEmail: "",
  clientPhone: "",
  expiresOn: "",
};

// Today's date in the browser's timezone, as YYYY-MM-DD for the date input's minimum
const today = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function NewLink() {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const onChange = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const body = {
      title: form.title,
      description: form.description,
      amount: Number(form.amount),
      clientName: form.clientName,
      clientEmail: form.clientEmail,
      clientPhone: form.clientPhone,
    };
    // The link stops working at the end of the chosen day, Nairobi time
    if (form.expiresOn) {
      body.expiresAt = new Date(
        `${form.expiresOn}T23:59:59+03:00`,
      ).toISOString();
    }

    try {
      const { link } = await linksApi.create(body);
      setCreated(link);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    const url = payUrl(created.slug);
    const greeting = created.clientName ? `Hi ${created.clientName}, ` : "Hi, ";
    const message = `${greeting}here is your payment link for ${created.title} (${formatKes(created.amount)}): ${url}`;
    const number = toInternationalPhone(created.clientPhone);
    const whatsapp = `https://wa.me/${number ?? ""}?text=${encodeURIComponent(message)}`;

    return (
      <div className="page-narrow">
        <h1>Your link is ready</h1>
        <hr className="accent-rule" />

        <div className="card stack">
          <div>
            <p className="row-title">{created.title}</p>
            <p
              className="amount"
              style={{ margin: 0, fontSize: "var(--text-2xl)" }}
            >
              {formatKes(created.amount)}
            </p>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="share-url">
              Payment link
            </label>
            <input
              id="share-url"
              className="input"
              readOnly
              value={url}
              onFocus={(event) => event.target.select()}
            />
          </div>

          <div className="share-row">
            <CopyButton
              text={url}
              className="btn btn-primary"
              label="Copy link"
            />
            <a
              className="btn btn-secondary"
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              Share on WhatsApp
            </a>
          </div>

          {created.clientEmail && (
            <p className="hint" style={{ margin: 0 }}>
              Once it is paid, the receipt is emailed to {created.clientEmail}.
            </p>
          )}
        </div>

        <div className="share-row" style={{ marginTop: "var(--space-5)" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setCreated(null);
              setForm(EMPTY);
            }}
          >
            Create another
          </button>
          <Link to="/dashboard" className="btn btn-secondary btn-sm">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <h1>New payment link</h1>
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
          <label className="label" htmlFor="title">
            What is the payment for?
          </label>
          <input
            className="input"
            id="title"
            name="title"
            placeholder="Logo design and brand kit"
            value={form.title}
            onChange={onChange}
            required
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="description">
            Details <span className="muted">(optional)</span>
          </label>
          <textarea
            className="input"
            id="description"
            name="description"
            value={form.description}
            onChange={onChange}
          />
          <span className="hint">
            Shown on the payment page and the receipt.
          </span>
        </div>

        <div className="field">
          <label className="label" htmlFor="amount">
            Amount (KES)
          </label>
          <input
            className="input"
            id="amount"
            name="amount"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            placeholder="1500"
            value={form.amount}
            onChange={onChange}
            required
          />
        </div>

        <div className="form-grid two">
          <div className="field">
            <label className="label" htmlFor="clientName">
              Client name <span className="muted">(optional)</span>
            </label>
            <input
              className="input"
              id="clientName"
              name="clientName"
              autoComplete="off"
              value={form.clientName}
              onChange={onChange}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="clientPhone">
              Client phone <span className="muted">(optional)</span>
            </label>
            <input
              className="input"
              id="clientPhone"
              name="clientPhone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="0712 345 678"
              value={form.clientPhone}
              onChange={onChange}
            />
            <span className="hint">
              Lets WhatsApp open their chat directly.
            </span>
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="clientEmail">
            Client email <span className="muted">(optional)</span>
          </label>
          <input
            className="input"
            id="clientEmail"
            name="clientEmail"
            type="email"
            autoComplete="off"
            value={form.clientEmail}
            onChange={onChange}
          />
          <span className="hint">
            Their receipt is emailed here when they pay.
          </span>
        </div>

        <div className="field">
          <label className="label" htmlFor="expiresOn">
            Expires on <span className="muted">(optional)</span>
          </label>
          <input
            className="input"
            id="expiresOn"
            name="expiresOn"
            type="date"
            min={today()}
            value={form.expiresOn}
            onChange={onChange}
          />
          <span className="hint">
            The link stops working at the end of this day, Nairobi time.
          </span>
        </div>

        <button
          className="btn btn-primary btn-block"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Creating..." : "Create payment link"}
        </button>
      </form>
    </div>
  );
}
