import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { HomeIcon, PlusIcon, UserIcon } from "./Icons.jsx";

const navClass = ({ isActive }) => (isActive ? "nav-link active" : "nav-link");

export default function AppLayout() {
  const { logout } = useAuth();
  const { pathname } = useLocation();

  // Home stays highlighted while you are inside a link, like drilling into a feed item
  const homeActive =
    pathname === "/dashboard" ||
    (pathname.startsWith("/links/") && pathname !== "/links/new");
  const addActive = pathname === "/links/new";
  const accountActive = pathname.startsWith("/account");

  return (
    <>
      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/dashboard" className="wordmark">
            Paylink
          </Link>

          {/* Desktop navigation: hidden on phones, where the tab bar takes over */}
          <nav className="app-nav" aria-label="Main">
            <NavLink to="/dashboard" className={navClass}>
              Dashboard
            </NavLink>
            <NavLink to="/links/new" className={navClass}>
              New link
            </NavLink>

            <NavLink
              to="/account"
              className={({ isActive }) =>
                isActive ? "nav-icon active" : "nav-icon"
              }
              aria-label="Account"
              title="Account"
            >
              <UserIcon width={20} height={20} />
            </NavLink>
            {/* 
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={logout}
            >
              Log out
            </button> */}
          </nav>
        </div>
      </header>

      <main className="container page">
        <Outlet />
      </main>

      {/* Phone navigation */}
      <nav className="tabbar" aria-label="Main">
        <Link
          to="/dashboard"
          className={homeActive ? "tab active" : "tab"}
          aria-current={homeActive ? "page" : undefined}
        >
          <HomeIcon />
          <span>Home</span>
        </Link>
        <Link
          to="/links/new"
          className={addActive ? "tab tab-add active" : "tab tab-add"}
          aria-label="New payment link"
          aria-current={addActive ? "page" : undefined}
        >
          <span className="tab-add-icon">
            <PlusIcon />
          </span>
        </Link>
        <Link
          to="/account"
          className={accountActive ? "tab active" : "tab"}
          aria-current={accountActive ? "page" : undefined}
        >
          <UserIcon />
          <span>Account</span>
        </Link>
      </nav>
    </>
  );
}
