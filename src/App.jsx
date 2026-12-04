import { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import PrivateRoute from "./PrivateRoute";
import Menu from "./menubar";
import AddForm from "./addForm";
import Dashboard from "./dashboard";
import Good from "./Good";
import Login from "./Login";
import Profile from "./Profile";
import "./App.css";

function AppWrapper() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAuthPage = location.pathname === "/login";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (loading && !isAuthPage) {
    return (
      <div
        className="App"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          color: "var(--text-secondary)",
          fontSize: "14px",
        }}
      >
        <span className="material-symbols-outlined icon-spin" style={{ fontSize: "20px", color: "var(--primary)" }}>
          progress_activity
        </span>
        <span>Checking session...</span>
      </div>
    );
  }

  if (isAuthPage) {
    return (
      <div className="App">
        <Routes>
          <Route path="/login" element={<Login />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="App">
      <Menu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="app-shell">
        <header className="top-header">
          <div className="top-header-mobile-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <div className="menu-brand">
              <div className="menu-brand-icon">
                <span className="material-symbols-outlined filled">check_circle</span>
              </div>
              <span className="menu-brand-text">Habitify</span>
            </div>
          </div>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <span className="material-symbols-outlined">
              {theme === "dark" ? "light_mode" : "dark_mode"}
            </span>
          </button>

          <button
            type="button"
            className="header-avatar-btn"
            onClick={() => navigate("/profile")}
            aria-label="Profile"
            title="Account Profile"
          >
            <span className="material-symbols-outlined filled" style={{ fontSize: "18px" }}>
              person
            </span>
          </button>
        </header>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<PrivateRoute><Good /></PrivateRoute>} />
            <Route path="/addForm" element={<PrivateRoute><AddForm /></PrivateRoute>} />
            <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <AppWrapper />
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
