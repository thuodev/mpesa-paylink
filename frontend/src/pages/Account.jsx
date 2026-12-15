import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { ChevronRightIcon } from "../components/Icons.jsx";

export default function Account() {
  const { user, logout } = useAuth();

  return (
    <div className="page-narrow">
      <div className="account-head">
        <div className="avatar" aria-hidden="true">
          {user.businessName.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1>{user.businessName}</h1>
          <p className="muted">{user.email}</p>
        </div>
      </div>

      <div
        className="list"
        style={{ margin: "var(--space-6) 0 var(--space-5)" }}
      >
        <Link to="/account/profile" className="list-row">
          <div>
            <p className="list-row-title">Edit profile</p>
            <p className="list-row-sub">Business name, your name, phone</p>
          </div>
          <ChevronRightIcon />
        </Link>

        <Link to="/account/password" className="list-row">
          <div>
            <p className="list-row-title">Change password</p>
            <p className="list-row-sub">Keep your account secure</p>
          </div>
          <ChevronRightIcon />
        </Link>
      </div>

      <button
        type="button"
        className="btn btn-secondary btn-block"
        onClick={logout}
      >
        Log out
      </button>
    </div>
  );
}
