import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { apiRequest } from "./api/client";
import { getLocalToday } from "./utils/date";
import "./css/profile.css";

function getInitials(username = "") {
  const clean = username.trim();
  if (!clean) return "U";
  return clean.slice(0, 2).toUpperCase();
}

function getWeekdayShort(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return ["S", "M", "T", "W", "T", "F", "S"][dt.getUTCDay()];
}

function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [weeklyProgress, setWeeklyProgress] = useState([]);
  const [completionRateToday, setCompletionRateToday] = useState(0);

  useEffect(() => {
    const today = getLocalToday();
    apiRequest(`/api/dashboard/summary?today=${today}`)
      .then((data) => {
        if (Array.isArray(data?.weeklyProgress)) {
          setWeeklyProgress(data.weeklyProgress);
        }
        setCompletionRateToday(data?.completionRateToday || 0);
      })
      .catch(() => {
        // Non-blocking: profile still renders core account info
      });
  }, []);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      navigate("/login");
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-eyebrow-row">
          <div className="profile-eyebrow-left">
            <span className="profile-eyebrow">ACCOUNT OVERVIEW</span>
            <span className="live-sync-pill">
              <span className="live-sync-dot pulse-dot" />
              Live Sync
            </span>
          </div>
        </div>
        <h1>Profile</h1>
        <p>Your signed-in Habitify account details.</p>
      </div>

      <div className="profile-card">
        <div className="profile-identity-row">
          <div className="profile-identity-left">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar">{getInitials(user?.username)}</div>
              <div className="profile-verified-badge" aria-hidden="true">
                <span className="material-symbols-outlined filled">verified</span>
              </div>
            </div>
            <div>
              <div className="profile-username">{user?.username}</div>
              <div className="profile-subtext">Signed-in Habitify account</div>
            </div>
          </div>

          <span className="active-member-pill">
            <span className="material-symbols-outlined">check</span>
            Active Member
          </span>
        </div>

        <div className="profile-details-grid">
          <div className="profile-detail-item">
            <span className="profile-detail-label">Account State</span>
            <div className="profile-detail-value">
              <span className="live-sync-dot" style={{ width: "8px", height: "8px" }} />
              <span>Authenticated</span>
            </div>
            <span className="profile-detail-note">Active session</span>
          </div>

          <div className="profile-detail-item">
            <span className="profile-detail-label">Authentication</span>
            <div className="profile-detail-value">
              <span className="material-symbols-outlined" style={{ fontSize: "15px", color: "var(--primary)" }}>
                key
              </span>
              <span>HttpOnly JWT Session</span>
            </div>
            <span className="profile-detail-note">CSRF-protected cookie</span>
          </div>
        </div>

        {weeklyProgress.length > 0 && (
          <div className="profile-commitment">
            <div className="profile-commitment-header">
              <div className="profile-commitment-title">
                <span className="material-symbols-outlined">insights</span>
                <span>Weekly Activity</span>
              </div>
              <span className="profile-commitment-rate">{completionRateToday}% today</span>
            </div>

            <div className="profile-week-track">
              {weeklyProgress.map((day, idx) => {
                const isToday = idx === weeklyProgress.length - 1;
                const hasCompletion = day.completed > 0;
                return (
                  <div className="profile-day-col" key={day.fullDate}>
                    <div
                      className={`profile-day-box ${hasCompletion ? "done" : ""}`}
                      title={`${day.fullDate}: ${day.completed}/${day.total} completed`}
                    >
                      {hasCompletion ? (
                        <span className="material-symbols-outlined">check</span>
                      ) : isToday ? (
                        <span
                          className="live-sync-dot pulse-dot"
                          style={{ backgroundColor: "var(--primary)" }}
                        />
                      ) : null}
                    </div>
                    <span className={`profile-day-label ${isToday ? "today" : ""}`}>
                      {getWeekdayShort(day.fullDate)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="profile-signout-wrap">
          <button
            type="button"
            className="profile-signout-btn"
            onClick={handleLogout}
            disabled={signingOut}
          >
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              {signingOut ? "progress_activity" : "logout"}
            </span>
            <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
          </button>

          <div className="profile-session-note">
            <span className="material-symbols-outlined">lock</span>
            <span>Session active via secure HTTP-only cookie</span>
          </div>
        </div>
      </div>

      <div className="profile-privacy-banner">
        <span className="material-symbols-outlined filled">shield</span>
        <p>
          <strong>Privacy &amp; Integrity:</strong> Personal routines, streaks, and completion logs
          are scoped strictly to your authenticated account.
        </p>
      </div>
    </div>
  );
}

export default Profile;
