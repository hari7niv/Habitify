import "./css/box.css";
import { useState } from "react";

const PRIORITY_LABELS = {
  low: "Low Priority",
  medium: "Medium Priority",
  high: "High Priority",
};

function Box({ habitItem, onToggleToday, onUpdate, onDelete }) {
  const {
    _id,
    title,
    description,
    category,
    priority = "low",
    startDate,
    isArchived,
    completedOnDate,
    currentStreak = 0,
    bestStreak = 0,
  } = habitItem;

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [draft, setDraft] = useState({
    title: title || "",
    description: description || "",
    category: category || "General",
    priority: priority || "low",
  });

  const openEdit = () => {
    setDraft({
      title: title || "",
      description: description || "",
      category: category || "General",
      priority: priority || "low",
    });
    setIsEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdate(_id, draft);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggleToday();
    } finally {
      setToggling(false);
    }
  };

  const priorityClass = (priority || "low").toLowerCase();
  const priorityLabel = PRIORITY_LABELS[priorityClass] || "Low Priority";

  return (
    <>
      <div className="habit-card">
        <div className="habit-card-top">
          <div className="habit-card-meta-row">
            <div className="habit-badges">
              <span className="category-badge">{category || "General"}</span>
              <span className={`priority-badge ${priorityClass}`}>{priorityLabel}</span>
            </div>

            <div className="habit-icon-actions">
              <button
                type="button"
                className="habit-icon-btn"
                title="Edit habit"
                aria-label="Edit habit"
                onClick={openEdit}
              >
                <span className="material-symbols-outlined">edit</span>
              </button>
              <button
                type="button"
                className="habit-icon-btn"
                title={isArchived ? "Restore" : "Archive"}
                aria-label={isArchived ? "Restore habit" : "Archive habit"}
                onClick={() => onUpdate(_id, { isArchived: !isArchived })}
              >
                <span className="material-symbols-outlined">
                  {isArchived ? "unarchive" : "archive"}
                </span>
              </button>
              <button
                type="button"
                className="habit-icon-btn danger"
                title="Delete"
                aria-label="Delete habit"
                onClick={onDelete}
              >
                <span className="material-symbols-outlined">delete</span>
              </button>
            </div>
          </div>

          <div>
            <h2 className={`habit-title ${completedOnDate && !isArchived ? "completed" : ""}`}>
              {title}
            </h2>
            {description && <p className="habit-desc">{description}</p>}
            {startDate && <p className="habit-start-date">Started {startDate}</p>}
          </div>
        </div>

        <div className="habit-card-footer">
          <div className={`streak-pill ${currentStreak > 0 ? "active" : ""}`}>
            <span className={`material-symbols-outlined ${currentStreak > 0 ? "filled" : ""}`}>
              local_fire_department
            </span>
            <span>
              {currentStreak}d current · {bestStreak}d best
            </span>
          </div>

          {!isArchived && (
            <button
              type="button"
              className={`complete-toggle-btn ${completedOnDate ? "done" : "pending"}`}
              onClick={handleToggle}
              disabled={toggling}
            >
              <span className="material-symbols-outlined">
                {completedOnDate ? "check" : "circle"}
              </span>
              <span>
                {toggling
                  ? "Updating..."
                  : completedOnDate
                  ? "Completed Today"
                  : "Mark Done Today"}
              </span>
            </button>
          )}
        </div>
      </div>

      {isEditing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby={`edit-title-${_id}`}>
          <form className="modal-card" onSubmit={handleSave}>
            <div className="modal-header">
              <h2 id={`edit-title-${_id}`} className="modal-title">Edit Habit</h2>
            </div>

            <div className="edit-form-fields">
              <div>
                <label htmlFor={`edit-habit-title-${_id}`}>Habit Title</label>
                <input
                  id={`edit-habit-title-${_id}`}
                  className="edit-input"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor={`edit-habit-desc-${_id}`}>Description</label>
                <textarea
                  id={`edit-habit-desc-${_id}`}
                  className="edit-textarea"
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor={`edit-habit-cat-${_id}`}>Category</label>
                <input
                  id={`edit-habit-cat-${_id}`}
                  className="edit-input"
                  type="text"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor={`edit-habit-prio-${_id}`}>Priority</label>
                <select
                  id={`edit-habit-prio-${_id}`}
                  className="edit-input"
                  value={draft.priority}
                  onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsEditing(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="edit-save-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default Box;
