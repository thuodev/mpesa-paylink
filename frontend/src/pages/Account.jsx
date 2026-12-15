import { useAuth } from "../auth/AuthContext.jsx";

export default function Account() {
  const { user, logout } = useAuth();

  return (
    <div className="page-narrow">
      <h1>Account</h1>
      <hr className="accent-rule" />

      <div className="card">
        <dl className="facts">
          <dt>Business</dt>
          <dd>{user.businessName}</dd>
          <dt>Name</dt>
          <dd>{user.ownerName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          {user.phone && (
            <>
              <dt>Phone</dt>
              <dd>{user.phone}</dd>
            </>
          )}
        </dl>
      </div>

      <button
        type="button"
        className="btn btn-secondary btn-block"
        style={{ marginTop: "var(--space-5)" }}
        onClick={logout}
      >
        Log out
      </button>
    </div>
  );
}
