import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import "./css/dashbord.css";
import Dashbox from "./dashbox";
import { apiRequest } from "./api/client";
import { getLocalToday } from "./utils/date";
import { useTheme } from "./context/ThemeContext";

function formatShortDay(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getUTCDay()];
  return `${day} ${dateStr.slice(5)}`;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="custom-chart-tooltip">
      {item.completed} completed ({item.fullDate})
    </div>
  );
}

function Dashboard() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [summary, setSummary] = useState(null);
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    const today = getLocalToday();
    try {
      const [summaryData, habitsData] = await Promise.all([
        apiRequest(`/api/dashboard/summary?today=${today}`),
        apiRequest(`/api/habits?archived=false&date=${today}`),
      ]);
      setSummary(summaryData);
      setHabits(Array.isArray(habitsData) ? habitsData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="dashboard">
        <div className="dashboard-header">
          <div className="dashboard-title-row">
            <h1>Dashboard</h1>
          </div>
          <p className="dashboard-subtitle">Loading your daily summary...</p>
        </div>
        <div className="kpi-grid">
          <div className="skeleton-box" style={{ height: "110px" }} />
          <div className="skeleton-box" style={{ height: "110px" }} />
          <div className="skeleton-box" style={{ height: "110px" }} />
          <div className="skeleton-box" style={{ height: "110px" }} />
        </div>
        <div className="skeleton-box" style={{ height: "320px" }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="dashboard-header">
          <div className="dashboard-title-row">
            <h1>Dashboard</h1>
          </div>
        </div>
        <div className="alert-error" role="alert">
          <div className="alert-error-left">
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              error
            </span>
            <span>{error}</span>
          </div>
          <button type="button" className="alert-retry-btn" onClick={loadDashboard}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const totalActive = summary?.totalActive || 0;
  const completedToday = summary?.completedToday || 0;
  const completionRateToday = summary?.completionRateToday || 0;
  const weeklyProgress = (summary?.weeklyProgress || []).map((item, idx, arr) => ({
    ...item,
    label: idx === arr.length - 1 ? `Today ${item.date}` : formatShortDay(item.fullDate),
    isToday: idx === arr.length - 1,
  }));

  const weeklySum = weeklyProgress.reduce((acc, d) => acc + (d.completed || 0), 0);
  const weeklyAvg = weeklyProgress.length > 0 ? (weeklySum / weeklyProgress.length).toFixed(1) : "0.0";

  const priorityMap = { high: 0, medium: 0, low: 0 };
  for (const item of summary?.priorityCounts || []) {
    if (priorityMap[item.name] !== undefined) {
      priorityMap[item.name] = item.value;
    }
  }
  const pct = (val) => (totalActive > 0 ? Math.round((val / totalActive) * 100) : 0);

  const circumference = 94.2;
  const dashOffset = circumference - (circumference * completionRateToday) / 100;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="dashboard-title-row">
          <h1>Dashboard</h1>
          <span className="target-sync-pill">
            <span className="target-sync-dot pulse-dot" />
            Target Sync: Active
          </span>
        </div>
        <p className="dashboard-subtitle">
          You&apos;ve completed <strong>{completedToday} of {totalActive}</strong> habits today.
        </p>
      </div>

      <Dashbox summary={summary} />

      <div className="chart-card">
        <div className="chart-header">
          <div>
            <h2>Last 7 Days Completions</h2>
            <p>Daily completed habit count across active habits</p>
          </div>
          <div className="chart-legend">
            <span className="chart-legend-box" />
            <span>Completed</span>
          </div>
        </div>

        <div className="chart-canvas">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyProgress} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? "#263248" : "#eaedff"}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: isDark ? "#cbd5e1" : "#3e4947", fontSize: 11, fontWeight: 500 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: isDark ? "#94a3b8" : "#6e7977", fontSize: 11 }}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: isDark ? "rgba(35, 46, 66, 0.5)" : "rgba(234, 237, 255, 0.5)" }}
              />
              <Bar dataKey="completed" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {weeklyProgress.map((entry) => (
                  <Cell
                    key={entry.fullDate}
                    fill={
                      entry.isToday
                        ? isDark
                          ? "#14b8a6"
                          : "#005c55"
                        : "#0f766e"
                    }
                    fillOpacity={entry.isToday ? 1 : 0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-footer">
          <span>
            Past 7 days average: <strong>{weeklyAvg} habits/day</strong>
          </span>
          <span>
            Active habits: <strong>{totalActive}</strong>
          </span>
        </div>
      </div>

      <div className="dashboard-bottom-grid">
        <div className="analytics-panel">
          <div className="panel-header">
            <div>
              <h3>Active Habits by Priority</h3>
              <span>Breakdown of your active daily habits</span>
            </div>
            <span className="panel-total">{totalActive} active total</span>
          </div>

          <div className="priority-bar-track">
            {totalActive > 0 && (
              <>
                <div
                  className="priority-seg-high"
                  style={{ width: `${pct(priorityMap.high)}%` }}
                  title={`High Priority: ${pct(priorityMap.high)}%`}
                />
                <div
                  className="priority-seg-medium"
                  style={{ width: `${pct(priorityMap.medium)}%` }}
                  title={`Medium Priority: ${pct(priorityMap.medium)}%`}
                />
                <div
                  className="priority-seg-low"
                  style={{ width: `${pct(priorityMap.low)}%` }}
                  title={`Low Priority: ${pct(priorityMap.low)}%`}
                />
              </>
            )}
          </div>

          <div className="priority-legend-row">
            <div className="priority-legend-item">
              <span className="priority-dot" style={{ backgroundColor: "var(--error)" }} />
              <span>
                {priorityMap.high} High <strong>{pct(priorityMap.high)}%</strong>
              </span>
            </div>
            <div className="priority-legend-item">
              <span className="priority-dot" style={{ backgroundColor: "var(--tertiary-container)" }} />
              <span>
                {priorityMap.medium} Medium <strong>{pct(priorityMap.medium)}%</strong>
              </span>
            </div>
            <div className="priority-legend-item">
              <span className="priority-dot" style={{ backgroundColor: "var(--text-muted)" }} />
              <span>
                {priorityMap.low} Low <strong>{pct(priorityMap.low)}%</strong>
              </span>
            </div>
          </div>

          {habits.length > 0 && (
            <div className="snippet-list">
              {habits.slice(0, 4).map((habit) => (
                <div className="snippet-row" key={habit._id}>
                  <div className="snippet-row-left">
                    {habit.completedOnDate ? (
                      <span className="snippet-check">
                        <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>
                          check
                        </span>
                      </span>
                    ) : (
                      <span className="snippet-pending-dot">
                        <span />
                      </span>
                    )}
                    <span className={`snippet-title ${habit.completedOnDate ? "done" : ""}`}>
                      {habit.title}
                    </span>
                  </div>
                  <span className="snippet-status">
                    {habit.completedOnDate ? "Completed" : `${habit.priority} priority`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="analytics-panel">
          <div className="panel-header">
            <div>
              <h3>Today&apos;s Focus</h3>
              <span>Daily completion status</span>
            </div>
          </div>

          <div className="rhythm-box">
            <div>
              <span className="rhythm-eyebrow">Today&apos;s Rate</span>
              <div className="rhythm-value-row">
                <span className="rhythm-value">{completionRateToday}%</span>
                <span className="rhythm-total">/ 100%</span>
              </div>
              <span className="rhythm-sub">
                <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>
                  verified
                </span>
                {completedToday} of {totalActive} completed
              </span>
            </div>

            <div className="rhythm-gauge">
              <svg viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={isDark ? "#232e42" : "#dae2fd"}
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={isDark ? "#14b8a6" : "#005c55"}
                  strokeWidth="3"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="rhythm-gauge-text">{completionRateToday}%</span>
            </div>
          </div>

          <Link to="/" className="go-habits-btn">
            <span>Go to Today&apos;s Habits</span>
            <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
              arrow_forward
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
