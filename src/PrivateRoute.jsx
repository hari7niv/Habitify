import { Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "60vh",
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

  return user ? children : <Navigate to="/login" replace />;
}

export default PrivateRoute;
