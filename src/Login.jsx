import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useTheme } from "./context/ThemeContext";
import "./css/login.css";

function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (isRegistering) {
        await register(form);
      } else {
        await login(form);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Server error. Try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering((prev) => !prev);
    setError("");
  };

  return (
    <div className="login-container">
      <button
        type="button"
        className="login-theme-toggle theme-toggle-btn"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        <span className="material-symbols-outlined">
          {theme === "dark" ? "light_mode" : "dark_mode"}
        </span>
      </button>

      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-emblem">
            <span className="material-symbols-outlined filled">check</span>
          </div>
          <span className="login-brand-name">Habitify</span>
        </div>

        <div className="login-header">
          <h1>{isRegistering ? "Create account" : "Welcome back"}</h1>
          <p>
            {isRegistering
              ? "Build consistent routines with disciplined daily tracking."
              : "Enter your credentials to continue tracking your daily habits."}
          </p>
        </div>

        {error && (
          <div className="login-error" role="alert">
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              error
            </span>
            <span>{error}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="username">Username</label>
            <div className="login-input-wrap">
              <input
                className="login-input"
                id="username"
                type="text"
                name="username"
                placeholder="Username"
                value={form.username}
                onChange={handleChange}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <div className="login-input-wrap">
              <input
                className="login-input with-toggle"
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                autoComplete={isRegistering ? "new-password" : "current-password"}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
              >
                <span className="material-symbols-outlined">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <button type="submit" className="login-submit-btn" disabled={submitting}>
            {submitting && (
              <span className="material-symbols-outlined icon-spin" style={{ fontSize: "18px" }}>
                progress_activity
              </span>
            )}
            <span>
              {submitting
                ? isRegistering
                  ? "Creating..."
                  : "Authenticating..."
                : isRegistering
                ? "Create Account"
                : "Login"}
            </span>
          </button>
        </form>

        <div className="login-mode-switch">
          <span>{isRegistering ? "Already have an account?" : "Don't have an account?"}</span>
          <button type="button" className="login-mode-btn" onClick={toggleMode}>
            {isRegistering ? "Login" : "Register"}
          </button>
        </div>
      </div>

      <div className="login-footer-assurance">
        <span className="material-symbols-outlined filled">lock</span>
        <span>Encrypted, privacy-first habit accountability</span>
      </div>
    </div>
  );
}

export default Login;
