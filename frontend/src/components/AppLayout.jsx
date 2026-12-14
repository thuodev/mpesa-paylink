import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

const navClass = ({ isActive }) => (isActive ? "nav-link active" : "nav-link");

export default function AppLayout() {
  const { logout } = useAuth();

  return (
    <>
      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/dashboard" className="wordmark">
            Paylink
          </Link>

          <nav className="app-nav" aria-label="Main">
            <NavLink to="/dashboard" className={navClass}>
              Dashboard
            </NavLink>
            <NavLink to="/links/new" className={navClass}>
              New link
            </NavLink>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={logout}
            >
              Log out
            </button>
          </nav>
        </div>
      </header>

      <main className="container page">
        <Outlet />
      </main>
    </>
  );
}
