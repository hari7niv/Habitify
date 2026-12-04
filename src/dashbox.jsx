import "./css/dashbox.css";

function Dashbox({ summary }) {
  const {
    totalActive = 0,
    completedToday = 0,
    remainingToday = 0,
    completionRateToday = 0,
    longestCurrentStreak = 0,
  } = summary || {};

  return (
    <div className="kpi-grid">
      <div className="kpi-card">
        <div className="kpi-top">
          <span className="kpi-label">Completed Today</span>
          <span className="kpi-dot completed" />
        </div>
        <div className="kpi-body">
          <div className="kpi-value-row">
            <span className="kpi-value">{completedToday}</span>
            <span className="kpi-unit">/ {totalActive} routines</span>
          </div>
          <div className="kpi-progress-track">
            <div className="kpi-progress-fill" style={{ width: `${completionRateToday}%` }} />
          </div>
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-top">
          <span className="kpi-label">Remaining Today</span>
          <span className="kpi-dot remaining" />
        </div>
        <div className="kpi-body">
          <div className="kpi-value-row">
            <span className="kpi-value">{remainingToday}</span>
            <span className="kpi-unit">pending</span>
          </div>
          <span className="kpi-subtext">
            {remainingToday === 0 ? "All active habits completed" : "Remaining for today"}
          </span>
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-top">
          <span className="kpi-label">Completion Rate</span>
          <span className="kpi-dot rate" />
        </div>
        <div className="kpi-body">
          <div className="kpi-value-row">
            <span className="kpi-value">{completionRateToday}%</span>
          </div>
          <span className="kpi-subtext">Today&apos;s active completion rate</span>
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-top">
          <span className="kpi-label">Top Streak</span>
          <span
            className="material-symbols-outlined filled"
            style={{ fontSize: "20px", color: "var(--tertiary-container)" }}
          >
            local_fire_department
          </span>
        </div>
        <div className="kpi-body">
          <div className="kpi-value-row">
            <span className="kpi-value">{longestCurrentStreak}d</span>
          </div>
          <span className="kpi-subtext accent">Longest active streak</span>
        </div>
      </div>
    </div>
  );
}

export default Dashbox;
