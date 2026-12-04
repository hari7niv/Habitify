import "./css/addForm.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "./api/client";
import { getLocalToday } from "./utils/date";

function AddForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "General",
    priority: "low",
    startDate: getLocalToday(),
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await apiRequest("/api/habits", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      setCreated(true);
      setTimeout(() => {
        navigate("/");
      }, 650);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="create-habit-page">
      <div className="create-habit-wrap">
        <div className="create-habit-card">
          <div>
            <div className="create-habit-meta">
              <span className="new-routine-badge">
                <span className="new-routine-dot" />
                NEW ROUTINE
              </span>
              <span className="step-indicator">STEP 1 OF 1</span>
            </div>
            <h1 className="create-habit-title">Add Daily Habit</h1>
            <p className="create-habit-subtitle">
              Create a new recurring daily habit to track your consistency.
            </p>
          </div>

          {error && (
            <div className="alert-error" role="alert">
              <div className="alert-error-left">
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                  error
                </span>
                <span>{error}</span>
              </div>
            </div>
          )}

          <form className="habit-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <div className="form-label-row">
                <label htmlFor="title">
                  Habit Title <span className="required-star">*</span>
                </label>
                <span className="form-hint">Actionable name</span>
              </div>
              <div className="input-icon-wrap">
                <span className="material-symbols-outlined input-left-icon">edit_note</span>
                <input
                  className="form-control"
                  type="text"
                  name="title"
                  id="title"
                  placeholder="e.g., Read 20 pages, Morning Jog"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <div className="form-label-row">
                <label htmlFor="description">Description</label>
                <span className="form-hint">Optional context</span>
              </div>
              <textarea
                className="form-textarea"
                name="description"
                id="description"
                rows={3}
                placeholder="Add extra details, context, or triggers..."
                value={formData.description}
                onChange={handleChange}
              />
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <div className="form-label-row">
                  <label htmlFor="category">Category</label>
                </div>
                <div className="input-icon-wrap">
                  <span className="material-symbols-outlined input-left-icon">label</span>
                  <input
                    className="form-control"
                    type="text"
                    name="category"
                    id="category"
                    list="habit-category-suggestions"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="General"
                  />
                  <datalist id="habit-category-suggestions">
                    <option value="General" />
                    <option value="Health" />
                    <option value="Mindfulness" />
                    <option value="Learning" />
                    <option value="Productivity" />
                    <option value="Fitness" />
                  </datalist>
                </div>
              </div>

              <div className="form-field">
                <div className="form-label-row">
                  <label htmlFor="priority">Priority Level</label>
                </div>
                <div className="input-icon-wrap">
                  <span className="material-symbols-outlined input-left-icon">flag</span>
                  <select
                    className="form-control is-select"
                    name="priority"
                    id="priority"
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                  <span className="material-symbols-outlined select-right-icon">expand_more</span>
                </div>
              </div>
            </div>

            <div className="form-field">
              <div className="form-label-row">
                <label htmlFor="startDate">Start Date</label>
                <span className="form-hint">Tracking begins</span>
              </div>
              <div className="input-icon-wrap">
                <span className="material-symbols-outlined input-left-icon">calendar_today</span>
                <input
                  className="form-control"
                  type="date"
                  name="startDate"
                  id="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="frequency-banner">
              <div className="frequency-banner-left">
                <span className="material-symbols-outlined">repeat</span>
                <span>Schedule Frequency: Daily</span>
              </div>
              <span className="frequency-badge">7 days / week</span>
            </div>

            <div className="form-actions-row">
              <button
                type="button"
                className="btn-cancel-ghost"
                onClick={() => navigate("/")}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`btn-submit-primary ${created ? "success" : ""}`}
                disabled={submitting || created}
              >
                <span className={`material-symbols-outlined ${submitting && !created ? "icon-spin" : ""}`} style={{ fontSize: "18px" }}>
                  {created ? "check" : submitting ? "progress_activity" : "add"}
                </span>
                <span>
                  {created ? "Habit Created!" : submitting ? "Adding..." : "Add Habit"}
                </span>
              </button>
            </div>
          </form>

          <div className="tip-callout">
            <span className="material-symbols-outlined filled">lightbulb</span>
            <p>
              <strong>Tip:</strong> Specific triggers make habits automatic. Anchor new routines
              right after existing cues like morning coffee or logging off work.
            </p>
          </div>
        </div>

        <div className="live-sync-footer-card">
          <div className="live-sync-footer-left">
            <div className="live-sync-icon-box">
              <span className="material-symbols-outlined">verified</span>
            </div>
            <div>
              <div className="live-sync-title">Automatic Streak Calibration</div>
              <div className="live-sync-subtitle">Synchronizes instantly with Today&apos;s Habits grid</div>
            </div>
          </div>
          <span className="live-sync-tag">LIVE SYNC</span>
        </div>
      </div>
    </div>
  );
}

export default AddForm;
