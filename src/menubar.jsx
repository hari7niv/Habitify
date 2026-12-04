import "./css/menubar.css";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

function Menu({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      onClose?.();
      navigate("/login");
    }
  };

  return (
    <>
      {isOpen && <div className="menu-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`menu-sidebar ${isOpen ? "open" : ""}`} aria-label="Main navigation">
        <div className="menu-top">
          <div className="menu-header">
            <NavLink to="/" className="menu-brand" onClick={onClose}>
              <div className="menu-brand-icon">
                <span className="material-symbols-outlined filled">check_circle</span>
              </div>
              <span className="menu-brand-text">Habitify</span>
            </NavLink>
            <button
              type="button"
              className="menu-close-btn"
              onClick={onClose}
              aria-label="Close navigation"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <ul className="menu-links">
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) => (isActive ? "active" : undefined)}
                onClick={onClose}
              >
                <span className="material-symbols-outlined">today</span>
                Today&apos;s Habits
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => (isActive ? "active" : undefined)}
                onClick={onClose}
              >
                <span className="material-symbols-outlined">bar_chart</span>
                Dashboard
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/addForm"
                className={({ isActive }) => (isActive ? "active" : undefined)}
                onClick={onClose}
              >
                <span className="material-symbols-outlined">add_circle</span>
                Create Habit
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/profile"
                className={({ isActive }) => (isActive ? "active" : undefined)}
                onClick={onClose}
              >
                <span className="material-symbols-outlined">account_circle</span>
                Profile
              </NavLink>
            </li>
          </ul>
        </div>

        <div className="logout-container">
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default Menu;
