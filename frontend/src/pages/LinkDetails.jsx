import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { linksApi, receiptHref } from "../api.js";
import CopyButton from "../components/CopyButton.jsx";
import StatusChip from "../components/StatusChip.jsx";
import { ChevronLeftIcon } from "../components/Icons.jsx";
import {
  formatDateTime,
  formatKes,
  payUrl,
  whatsappHref,
} from "../utils/format.js";

export default function LinkDetail() {
  const { id } = useParams();

  const [data, setData] = useState(null); // { link, payments }
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      const result = await linksApi.get(id);
      setData(result);
      setNotFound(false);
      setError("");
    } catch (err) {
      if (err.status === 404 || err.status === 400) setNotFound(true);
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const cancel = async () => {
    setCancelling(true);
    setActionError("");
    try {
      await linksApi.cancel(id);
      setConfirming(false);
    } catch (err) {
      setActionError(err.message);
    } finally {
      await load(); // either way, show the link as it now really is
      setCancelling(false);
    }
  };

  if (loading) return <p className="muted">Loading...</p>;

  if (notFound) {
    return (
      <div className="card empty">
        <h2>Link not found</h2>
        <p className="muted">
          This link does not exist, or it belongs to another account.
        </p>
        <Link to="/dashboard" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stack">
        <div className="alert alert-error" role="alert">
          {error}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={load}
        >
          Try again
        </button>
      </div>
    );
  }

  const { link, payments } = data;
  const url = payUrl(link.slug);
  const isActive = link.status === "active";

  return (
    <>
      <Link to="/dashboard" className="btn btn-secondary btn-sm back-btn">
        <ChevronLeftIcon width={18} height={18} />
        Dashboard
      </Link>

      <div className="page-head">
        <div>
          <h1>{link.title}</h1>
          <p
            className="amount"
            style={{
              margin: "var(--space-1) 0 0",
              fontSize: "var(--text-2xl)",
            }}
          >
            {formatKes(link.amount)}
          </p>
        </div>
        <StatusChip status={link.status} />
      </div>

      <div className="card">
        <dl className="facts">
          {link.description && (
            <>
              <dt>Details</dt>
              <dd>{link.description}</dd>
            </>
          )}
          <dt>Client</dt>
          <dd>{link.clientName ?? "-"}</dd>
          <dt>Email</dt>
          <dd>{link.clientEmail ?? "-"}</dd>
          <dt>Phone</dt>
          <dd>{link.clientPhone ?? "-"}</dd>
          <dt>Created</dt>
          <dd>{formatDateTime(link.createdAt)}</dd>
          {link.expiresAt && (
            <>
              <dt>Expires</dt>
              <dd>{formatDateTime(link.expiresAt)}</dd>
            </>
          )}
        </dl>
      </div>

      {isActive && (
        <>
          <h2 className="section-title">Share this link</h2>
          <div className="card stack">
            <input
              className="input"
              readOnly
              aria-label="Payment link"
              value={url}
              onFocus={(event) => event.target.select()}
            />
            <div className="share-row">
              <CopyButton text={url} className="btn btn-primary btn-sm" />
              <a
                className="btn btn-secondary btn-sm"
                href={whatsappHref(link)}
                target="_blank"
                rel="noreferrer"
              >
                Share on WhatsApp
              </a>
            </div>
          </div>
        </>
      )}

      <h2 className="section-title">Payments</h2>
      {payments.length === 0 ? (
        <p className="muted">No payment attempts yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Status</th>
                <th>Phone</th>
                <th>M-Pesa code</th>
                <th>
                  <span className="sr-only">Receipt</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td data-label="When">
                    {formatDateTime(p.paidAt ?? p.createdAt)}
                  </td>
                  <td data-label="Status">
                    <StatusChip status={p.status} />
                    {(p.status === "failed" || p.status === "cancelled") &&
                      p.resultDesc && <p className="row-sub">{p.resultDesc}</p>}
                  </td>
                  <td data-label="Phone">{p.phone}</td>
                  <td data-label="M-Pesa code">
                    {p.mpesaReceiptNumber ??
                      (p.status === "success" ? "Confirmed by M-Pesa" : "-")}
                  </td>
                  <td>
                    <div className="row-actions">
                      {p.receiptUrl && (
                        <a
                          className="btn btn-secondary btn-sm"
                          href={receiptHref(p.receiptUrl)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Receipt
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isActive && (
        <div style={{ marginTop: "var(--space-7)" }}>
          {actionError && (
            <div
              className="alert alert-error"
              role="alert"
              style={{ marginBottom: "var(--space-4)" }}
            >
              {actionError}
            </div>
          )}

          {!confirming ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setConfirming(true)}
            >
              Cancel link
            </button>
          ) : (
            <div className="card stack">
              <p style={{ margin: 0 }}>
                Cancel this link? Your client will no longer be able to pay it.
                This cannot be undone.
              </p>
              <div className="share-row">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={cancel}
                  disabled={cancelling}
                >
                  {cancelling ? "Cancelling..." : "Yes, cancel it"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirming(false)}
                  disabled={cancelling}
                >
                  Keep it
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
