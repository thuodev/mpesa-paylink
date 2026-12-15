import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { payApi, receiptHref } from "../api.js";
import { formatKes } from "../utils/format.js";

const POLL_MS = 3000;
const SLOW_AFTER_MS = 90000;
const STALLED_AFTER_MS = 180000;

// Which screen the latest payment status maps to
const phaseFromStatus = (status) => {
  const payment = status?.payment;
  if (payment?.status === "success") return "success";
  if (payment?.status === "pending") return "waiting";
  return "ready";
};

function Summary({ link }) {
  return (
    <>
      <p className="muted pay-business">{link.businessName}</p>
      <h1 className="pay-title">{link.title}</h1>
      {link.description && <p className="muted">{link.description}</p>}
      <div className="card pay-amount">
        <p className="stat-label">Amount due</p>
        <p className="amount">{formatKes(link.amount)}</p>
      </div>
    </>
  );
}

export default function Pay() {
  const { slug } = useParams();

  const [phase, setPhase] = useState("loading");
  const [link, setLink] = useState(null);
  const [result, setResult] = useState(null); // latest status response
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slow, setSlow] = useState(false);
  const [stalled, setStalled] = useState(false);
  const load = useCallback(async () => {
    setPhase("loading");
    try {
      const { link: found } = await payApi.getLink(slug);
      setLink(found);

      if (found.status === "cancelled" || found.status === "expired") {
        setPhase("unavailable");
        return;
      }

      // Active or paid: resume a payment in progress, or show the receipt of a paid link
      const status = await payApi.status(slug);
      setResult(status);
      setPhase(phaseFromStatus(status));
    } catch (err) {
      setPhase(err.status === 404 || err.status === 400 ? "notfound" : "error");
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (link) document.title = `Pay ${link.businessName}`;
  }, [link]);

  // While waiting, ask for the result every few seconds
  useEffect(() => {
    if (phase !== "waiting") return undefined;

    let stopped = false;
    let timer;
    const startedAt = Date.now();

    const tick = async () => {
      try {
        const status = await payApi.status(slug);
        if (stopped) return;

        const payment = status.payment;
        if (payment?.status === "success") {
          setResult(status);
          setPhase("success");
          return;
        }
        if (
          payment &&
          (payment.status === "failed" || payment.status === "cancelled")
        ) {
          setResult(status);
          setPhase("failed");
          return;
        }
        const waited = Date.now() - startedAt;
        setSlow(waited > SLOW_AFTER_MS);
        setStalled(waited > STALLED_AFTER_MS);
      } catch {
        // A network blip must not abort the wait: just try again
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };

    timer = setTimeout(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [phase, slug]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await payApi.start(slug, phone);
      setSlow(false);
      setStalled(false);
      setPhase("waiting");
    } catch (err) {
      // 409 can mean a prompt is already open, or the link was paid: check before showing an error
      if (err.status === 409) {
        try {
          const status = await payApi.status(slug);
          const next = phaseFromStatus(status);
          if (next !== "ready") {
            setResult(status);
            setPhase(next);
            return;
          }
        } catch {
          // fall through to the original message
        }
      }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderContent = () => {
    switch (phase) {
      case "loading":
        return <p className="muted pay-center">Loading...</p>;

      case "error":
        return (
          <div className="stack">
            <div className="alert alert-error" role="alert">
              We could not load this payment page. Check your connection and try
              again.
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={load}
            >
              Try again
            </button>
          </div>
        );

      case "notfound":
        return (
          <div className="pay-state">
            <h2>Link not found</h2>
            <p className="muted">
              We could not find this payment link. Check the address, or ask the
              business to send it again.
            </p>
          </div>
        );

      case "unavailable":
        return (
          <>
            <p className="muted pay-business">{link.businessName}</p>
            <div className="pay-state">
              <h2>
                {link.status === "expired"
                  ? "This link has expired"
                  : "This link is no longer available"}
              </h2>
              <p className="muted">
                Please contact {link.businessName} and ask them for a new
                payment link.
              </p>
            </div>
          </>
        );

      case "ready":
        return (
          <>
            <Summary link={link} />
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
                <label className="label" htmlFor="phone">
                  M-Pesa phone number
                </label>
                <input
                  className="input"
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="0712 345 678"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
                <span className="hint">
                  You will get a prompt on this phone to enter your M-Pesa PIN.
                </span>
              </div>
              <button
                className="btn btn-primary btn-block"
                type="submit"
                disabled={submitting}
              >
                {submitting
                  ? "Sending request..."
                  : `Pay ${formatKes(link.amount)} with M-Pesa`}
              </button>
            </form>
          </>
        );

      case "waiting":
        return (
          <>
            <Summary link={link} />
            <div className="pay-state">
              <div
                className="spinner"
                role="status"
                aria-label="Waiting for payment"
              />
              <h2>Check your phone</h2>
              <p className="muted">
                Enter your M-Pesa PIN to approve the payment. This page updates
                by itself.
              </p>
              {slow && !stalled && (
                <p className="hint">
                  Still waiting. If you have already paid, your receipt will
                  appear here shortly.
                </p>
              )}
              {stalled && (
                <>
                  <p className="hint">
                    This is taking longer than usual. If no prompt reached your
                    phone, you can start over. If you have already paid, your
                    receipt will appear here shortly.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    style={{ marginTop: "var(--space-4)" }}
                    onClick={() => {
                      setError("");
                      setPhase("ready");
                    }}
                  >
                    Start over
                  </button>
                </>
              )}
            </div>
          </>
        );

      case "success": {
        const payment = result?.payment;
        return (
          <div className="pay-state">
            <div className="pay-mark pay-mark-success" aria-hidden="true">
              ✓
            </div>
            <h2>Payment received</h2>
            <p className="muted">
              {formatKes(link.amount)} paid to {link.businessName} for{" "}
              {link.title}
            </p>
            <div className="card" style={{ margin: "var(--space-5) 0" }}>
              <p className="stat-label">M-Pesa code</p>
              <p
                className="amount"
                style={{ margin: 0, fontSize: "var(--text-xl)" }}
              >
                {payment?.mpesaReceiptNumber ?? "Confirmed by M-Pesa"}
              </p>
            </div>
            {result?.receiptUrl && (
              <a
                className="btn btn-primary btn-block"
                href={receiptHref(result.receiptUrl)}
                target="_blank"
                rel="noreferrer"
              >
                Download receipt
              </a>
            )}
          </div>
        );
      }

      case "failed": {
        const payment = result?.payment;
        const cancelled = payment?.status === "cancelled";
        return (
          <>
            <Summary link={link} />
            <div className="pay-state">
              <div className="pay-mark pay-mark-danger" aria-hidden="true">
                !
              </div>
              <h2>
                {cancelled ? "Payment cancelled" : "Payment did not go through"}
              </h2>
              <p className="muted">
                {cancelled
                  ? "You cancelled the request on your phone. No money was taken."
                  : `${payment?.resultDesc ?? "Something went wrong."} If you were charged, please contact ${link.businessName}.`}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => {
                  setError("");
                  setPhase("ready");
                }}
              >
                Try again
              </button>
            </div>
          </>
        );
      }

      default:
        return null;
    }
  };

  return (
    <main className="pay-shell">
      <div className="card card-plain pay-card">{renderContent()}</div>
      <p className="pay-footer">
        Secure payment by M-Pesa · Powered by Paylink
      </p>
    </main>
  );
}
