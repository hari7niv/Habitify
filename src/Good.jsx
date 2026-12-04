import "./css/good.css";
import Box from "./box";
import ConfirmModal from "./components/ConfirmModal";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "./api/client";
import { getLocalToday } from "./utils/date";

function formatDisplayDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function getWeekdayLabel(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getUTCDay()];
}

function Good() {
  const [habits, setHabits] = useState([]);
  const [summary, setSummary] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState("");
  const today = getLocalToday();

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? "" : prev));
    }, 2800);
  }, []);

  const fetchHabits = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [habitsData, summaryData] = await Promise.all([
        apiRequest(`/api/habits?archived=${showArchived}&date=${today}`),
        apiRequest(`/api/dashboard/summary?today=${today}`),
      ]);
      setHabits(Array.isArray(habitsData) ? habitsData : []);
      setSummary(summaryData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [showArchived, today]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleToggleToday = async (id, currentlyCompleted) => {
    const method = currentlyCompleted ? "DELETE" : "PUT";
    try {
      await apiRequest(`/api/habits/${id}/completions/${today}?today=${today}`, { method });
      await fetchHabits();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdate = async (id, updates) => {
    try {
      const updated = await apiRequest(`/api/habits/${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      if (updates.isArchived !== undefined && updates.isArchived !== showArchived) {
        setHabits((prev) => prev.filter((h) => h._id !== id));
        showToast(updates.isArchived ? "Habit archived" : "Habit restored");
        apiRequest(`/api/dashboard/summary?today=${today}`)
          .then((s) => setSummary(s))
          .catch(() => {});
      } else {
        setHabits((prev) => prev.map((h) => (h._id === id ? { ...h, ...updated } : h)));
        showToast("Habit updated");
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/habits/${deleteTarget._id}`, { method: "DELETE" });
      setHabits((prev) => prev.filter((h) => h._id !== deleteTarget._id));
      setDeleteTarget(null);
      showToast("Habit deleted");
      apiRequest(`/api/dashboard/summary?today=${today}`)
        .then((s) => setSummary(s))
        .catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const totalActive = summary?.totalActive ?? habits.length;
  const completedToday = summary?.completedToday ?? habits.filter((h) => h.completedOnDate).length;
  const remainingToday = Math.max(0, totalActive - completedToday);
  const completionRate = summary?.completionRateToday ?? 0;
  const weeklyProgress = summary?.weeklyProgress || [];

  const weeklyTotals = weeklyProgress.reduce(
    (acc, day) => {
      acc.completed += day.completed || 0;
      acc.possible += day.total || 0;
      return acc;
    },
    { completed: 0, possible: 0 }
  );
  const weeklyRate =
    weeklyTotals.possible > 0
      ? Math.round((weeklyTotals.completed / weeklyTotals.possible) * 100)
      : 0;

  return (
    <div className="habits-page">
      <div className="habits-header-row">
        <div className="habits-header-left">
          <div className="habits-eyebrow-row">
            <span className="habits-eyebrow">ROUTINE TRACKER</span>
            <span className="habits-eyebrow-sep">/</span>
            <span className="habits-date-label">{formatDisplayDate(today)}</span>
          </div>
          <div className="habits-title-row">
            <h1>{showArchived ? "Archived Habits" : "Today's Habits"}</h1>
            {!showArchived && (
              <span className="habits-count-pill">
                <span className="habits-count-dot" />
                {completedToday} of {totalActive} completed ({completionRate}%)
              </span>
            )}
          </div>
        </div>

        <div className="habits-controls">
          <div className="segment-control" role="tablist" aria-label="Habit status filter">
            <button
              type="button"
              role="tab"
              aria-selected={!showArchived}
              className={`segment-btn ${!showArchived ? "active" : ""}`}
              onClick={() => setShowArchived(false)}
            >
              Active{!showArchived ? ` (${totalActive})` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={showArchived}
              className={`segment-btn ${showArchived ? "active" : ""}`}
              onClick={() => setShowArchived(true)}
            >
              Archived{showArchived ? ` (${habits.length})` : ""}
            </button>
          </div>

          <Link to="/addForm" className="new-habit-btn">
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              add
            </span>
            <span>New Habit</span>
          </Link>
        </div>
      </div>

      {!showArchived && !loading && summary && (
        <div className="velocity-card">
          <div className="velocity-left">
            <div className="velocity-top">
              <span className="velocity-title">Daily Velocity</span>
              <span className="velocity-rate">{completionRate}% Completion</span>
            </div>
            <div className="velocity-track">
              <div className="velocity-fill" style={{ width: `${completionRate}%` }} />
            </div>
            <span className="velocity-sub">
              {remainingToday === 0
                ? totalActive > 0
                  ? "All active habits completed today"
                  : "No active habits scheduled"
                : `${remainingToday} pending ${remainingToday === 1 ? "habit" : "habits"} remaining today`}
            </span>
          </div>

          {weeklyProgress.length > 0 && (
            <div className="velocity-matrix" aria-label="Last 7 days completions">
              {weeklyProgress.map((day, idx) => {
                const isToday = idx === weeklyProgress.length - 1;
                const isFull = day.total > 0 && day.completed >= day.total;
                const isPartial = !isFull && day.completed > 0;
                const badgeClass = isToday
                  ? "matrix-badge today"
                  : isFull
                  ? "matrix-badge full"
                  : isPartial
                  ? "matrix-badge partial"
                  : "matrix-badge";

                return (
                  <div className={`matrix-day ${isToday ? "today" : ""}`} key={day.fullDate}>
                    <span className="matrix-day-label">
                      {isToday ? "Today" : getWeekdayLabel(day.fullDate)}
                    </span>
                    <span className={badgeClass}>
                      {day.completed}/{day.total}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="alert-error" role="alert">
          <div className="alert-error-left">
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              error
            </span>
            <span>{error}</span>
          </div>
          <button type="button" className="alert-retry-btn" onClick={fetchHabits}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="box-container">
          <div className="skeleton-box" style={{ height: "172px" }} />
          <div className="skeleton-box" style={{ height: "172px" }} />
          <div className="skeleton-box" style={{ height: "172px" }} />
          <div className="skeleton-box" style={{ height: "172px" }} />
        </div>
      ) : habits.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-state-icon">
            <span className="material-symbols-outlined" style={{ fontSize: "24px" }}>
              {showArchived ? "inventory_2" : "today"}
            </span>
          </div>
          <h2>{showArchived ? "No archived habits." : "No active habits yet."}</h2>
          <p>
            {showArchived
              ? "Habits you archive will appear here so you can restore them anytime."
              : "Create your first daily habit to start building streaks and tracking consistency."}
          </p>
          {!showArchived && (
            <Link to="/addForm" className="new-habit-btn" style={{ marginTop: "4px" }}>
              <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                add
              </span>
              <span>Create Habit</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="box-container">
          {habits.map((habit) => (
            <Box
              key={habit._id}
              habitItem={habit}
              onToggleToday={() => handleToggleToday(habit._id, habit.completedOnDate)}
              onUpdate={handleUpdate}
              onDelete={() => setDeleteTarget(habit)}
            />
          ))}
        </div>
      )}

      {!showArchived && !loading && summary && (
        <div className="analytics-ribbon">
          <div className="analytics-ribbon-left">
            <div className="analytics-ribbon-icon">
              <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>
                insights
              </span>
            </div>
            <div>
              <p className="analytics-ribbon-title">
                7-day completion rate is currently {weeklyRate}%
              </p>
              <p className="analytics-ribbon-sub">
                {weeklyTotals.completed} completions recorded across your last 7 days.
              </p>
            </div>
          </div>

          <Link to="/dashboard" className="analytics-ribbon-link">
            <span>Full Analytics</span>
            <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
              arrow_forward
            </span>
          </Link>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Habit"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}" and all of its completion history?`
            : ""
        }
        confirmLabel="Delete Habit"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      {toast && (
        <div className="toast-banner" role="status">
          <span className="material-symbols-outlined" style={{ fontSize: "16px", color: "var(--secondary-container)" }}>
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default Good;
