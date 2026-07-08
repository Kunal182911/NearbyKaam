import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import { useNotifications } from "../context/NotificationContext.jsx";
import NotificationBell from "./NotificationBell.jsx";

const links = [
  { to: "/", label: "Home" },
  { to: "/providers", label: "Providers" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/profile", label: "Profile" },
];

export default function AppLayout() {
  const { unreadCount } = useNotifications();
  const { isAuthenticated, logout, user } = useAuth();
  const visibleLinks = user?.role === "provider"
    ? links.filter((link) => !["/", "/providers"].includes(link.to))
    : links;

  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/">
          Nearbykaaam
        </NavLink>
        <nav className="site-nav" aria-label="Primary navigation">
          {visibleLinks.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
          {unreadCount > 0 && <span className="nav-unread-badge">{unreadCount}</span>}
        </nav>
        <div className="auth-links">
          {isAuthenticated ? (
            <>
              <span className="header-user">{user.full_name}</span>
              <NotificationBell />
              <button className="text-button" type="button" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink className="button-link" to="/signup">
                Signup
              </NavLink>
            </>
          )}
        </div>
      </header>
      <main className="page-shell">
        <Outlet />
      </main>
    </div>
  );
}
