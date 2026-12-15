import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { linksApi } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import CopyButton from "../components/CopyButton.jsx";
import { ChevronRightIcon } from "../components/Icons.jsx";
import StatusChip from "../components/StatusChip.jsx";
import { formatDate, formatKes, payUrl } from "../utils/format.js";

export default function Dashboard() {
  const { user } = useAuth();

  const [data, setData] = useState(null); // { summary, links }
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0); // bump to reload

  useEffect(() => {
    let cancelled = false;

    Promise.all([linksApi.summary(), linksApi.list()])
      .then(([{ summary }, { links }]) => {
        if (cancelled) return;
        setData({ summary, links });
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setLoading(true);
    setAttempt((n) => n + 1);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <p
            className="muted"
            style={{ margin: 0, fontSize: "var(--text-sm)" }}
          >
            {user.businessName}
          </p>
          <h1>Dashboard</h1>
        </div>
        <Link to="/links/new" className="btn btn-primary only-desktop">
          New payment link
        </Link>
      </div>

      {loading && <p className="muted">Loading...</p>}

      {!loading && error && (
        <div className="stack">
          <div className="alert alert-error" role="alert">
            {error}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={retry}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="stats">
            <div className="stat stat-hero">
              <p className="stat-label">Collected</p>
              <p className="stat-value amount">
                {formatKes(data.summary.totalCollected)}
              </p>
              <p className="row-sub">
                from {data.summary.paymentsCount}{" "}
                {data.summary.paymentsCount === 1 ? "payment" : "payments"}
              </p>
            </div>
            <div className="stat">
              <p className="stat-label">Links</p>
              <p className="stat-value amount">{data.summary.totalLinks}</p>
            </div>
            <div className="stat">
              <p className="stat-label">Paid</p>
              <p className="stat-value amount">{data.summary.paidLinks}</p>
            </div>
            <div className="stat">
              <p className="stat-label">Waiting</p>
              <p className="stat-value amount">{data.summary.activeLinks}</p>
            </div>
          </div>

          {data.links.length === 0 ? (
            <div className="card empty">
              <h2>No payment links yet</h2>
              <p className="muted">
                Create your first link and send it to a client to get paid by
                M-Pesa.
              </p>
              <Link to="/links/new" className="btn btn-primary">
                Create a payment link
              </Link>
            </div>
          ) : (
            <>
              {/* Desktop: table */}
              <div className="table-wrap only-desktop">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Link</th>
                      <th className="num">Amount</th>
                      <th>Status</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.links.map((link) => (
                      <tr key={link.id}>
                        <td>
                          <p className="row-title">{link.title}</p>
                          <p className="row-sub">
                            {link.clientName ?? "No client name"} ·{" "}
                            {formatDate(link.createdAt)}
                          </p>
                        </td>
                        <td className="num">{formatKes(link.amount)}</td>
                        <td>
                          <StatusChip status={link.status} />
                        </td>
                        <td>
                          <div className="row-actions">
                            {link.status === "active" && (
                              <CopyButton text={payUrl(link.slug)} />
                            )}
                            <Link
                              to={`/links/${link.id}`}
                              className="btn btn-secondary btn-sm"
                            >
                              View
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Phone: app-style list, the whole row is one tap target */}
              <div className="list only-mobile">
                {data.links.map((link) => (
                  <Link
                    key={link.id}
                    to={`/links/${link.id}`}
                    className="list-row"
                  >
                    <div className="link-row-main">
                      <p className="row-title">{link.title}</p>
                      <p className="row-sub">
                        {link.clientName ?? "No client name"} ·{" "}
                        {formatDate(link.createdAt)}
                      </p>
                    </div>
                    <div className="link-row-side">
                      <span className="link-row-amount">
                        {formatKes(link.amount)}
                      </span>
                      <StatusChip status={link.status} />
                    </div>
                    <ChevronRightIcon width={18} height={18} />
                  </Link>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
