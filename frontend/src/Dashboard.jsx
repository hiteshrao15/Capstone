import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUp,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  Circle,
  Clock3,
  Filter,
  LayoutDashboard,
  Layers3,
  ListTodo,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import api, { getErrorMessage } from "./api.js";

const EMPTY_FORM = { title: "", description: "", status: "todo", priority: "medium", due_date: "" };

function formatDueDate(value) {
  if (!value) return null;
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short", day: "numeric", year: "numeric",
  });
}

function TaskDialog({ task, onClose, onSave }) {
  const [form, setForm] = useState(task ? {
    title: task.title,
    description: task.description || "",
    status: task.status,
    priority: task.priority,
    due_date: task.due_date || "",
  } : EMPTY_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const setField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave({ ...form, due_date: form.due_date || null, description: form.description || null });
      onClose();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "We couldn't save this task."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
        <div className="modal-heading">
          <div>
            <span className="section-kicker">{task ? "MAKE IT JUST RIGHT" : "ONE THING AT A TIME"}</span>
            <h2 id="task-modal-title">{task ? "Edit task" : "Create a task"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <form className="task-form" onSubmit={submit}>
          <label className="field-label">
            <span>Task name</span>
            <input autoFocus maxLength="200" required value={form.title} onChange={setField("title")} placeholder="What needs to get done?" />
          </label>
          <label className="field-label">
            <span>Description <em>optional</em></span>
            <textarea maxLength="5000" rows="3" value={form.description} onChange={setField("description")} placeholder="Add a few helpful details…" />
          </label>
          <div className="form-grid">
            <label className="field-label">
              <span>Priority</span>
              <select value={form.priority} onChange={setField("priority")}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select>
            </label>
            <label className="field-label">
              <span>Status</span>
              <select value={form.status} onChange={setField("status")}>
                <option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option>
              </select>
            </label>
          </div>
          <label className="field-label">
            <span>Due date <em>optional</em></span>
            <input type="date" value={form.due_date} onChange={setField("due_date")} />
          </label>
          {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}
              {task ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function StatCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </article>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const isOverdue = task.due_date && task.status !== "done" && new Date(`${task.due_date}T23:59:59`) < new Date();
  const statusText = { todo: "To do", in_progress: "In progress", done: "Completed" }[task.status];
  return (
    <article className={`task-card ${task.status === "done" ? "task-completed" : ""}`}>
      <button
        className={`task-check ${task.status === "done" ? "checked" : ""}`}
        type="button"
        aria-label={task.status === "done" ? "Mark as to do" : "Mark as completed"}
        title={task.status === "done" ? "Mark as to do" : "Mark as completed"}
        onClick={() => onStatusChange(task, task.status === "done" ? "todo" : "done")}
      >
        {task.status === "done" ? <CheckCircle2 size={21} /> : <Circle size={21} />}
      </button>
      <div className="task-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <span className={`priority-pill priority-${task.priority}`}><span />{task.priority}</span>
        </div>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <span className={`status-pill status-${task.status}`}>
            {task.status === "in_progress" ? <Clock3 size={13} /> : task.status === "done" ? <CheckCheck size={13} /> : <Circle size={13} />}
            {statusText}
          </span>
          {task.due_date && (
            <span className={`due-date ${isOverdue ? "is-overdue" : ""}`}>
              {isOverdue ? <AlertCircle size={13} /> : <CalendarDays size={13} />}
              {isOverdue ? "Overdue · " : ""}{formatDueDate(task.due_date)}
            </span>
          )}
        </div>
      </div>
      <div className="task-actions">
        {task.status !== "done" && task.status !== "in_progress" && (
          <button className="icon-button task-action-start" type="button" aria-label="Start task" title="Start task" onClick={() => onStatusChange(task, "in_progress")}><ArrowUp size={16} /></button>
        )}
        <button className="icon-button" type="button" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => onEdit(task)}><Pencil size={16} /></button>
        <button className="icon-button icon-danger" type="button" aria-label={`Delete ${task.title}`} title="Delete task" onClick={() => onDelete(task)}><Trash2 size={16} /></button>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, todo: 0, in_progress: 0, done: 0, overdue: 0 });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [dialogTask, setDialogTask] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(null);

  const signOut = useCallback(() => {
    localStorage.removeItem("taskflow_token");
    navigateRef.current("/login", { replace: true });
  }, []);

  const loadTasks = useCallback(async (filters = {}) => {
    const params = {};
    if (filters.q?.trim()) params.q = filters.q.trim();
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    const [taskResponse, statsResponse] = await Promise.all([
      api.get("/tasks", { params }),
      api.get("/tasks/stats"),
    ]);
    setTasks(taskResponse.data);
    setStats(statsResponse.data);
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      setLoading(true);
      try {
        const [profile] = await Promise.all([api.get("/auth/me"), loadTasks()]);
        if (active) setUser(profile.data);
      } catch (error) {
        if (!active) return;
        if (error.response?.status === 401) signOut();
        else setPageError(getErrorMessage(error, "Unable to load your dashboard. Check that the API is running."));
      } finally {
        if (active) setLoading(false);
      }
    }
    initialize();
    return () => { active = false; };
  }, [loadTasks, signOut]);

  useEffect(() => {
    if (loading) return undefined;
    const timer = window.setTimeout(async () => {
      setPageError("");
      try {
        await loadTasks({ q: query, status, priority });
      } catch (error) {
        if (error.response?.status === 401) signOut();
        else setPageError(getErrorMessage(error, "Unable to update your task list."));
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, status, priority, loading, loadTasks, signOut]);

  const visibleLabel = useMemo(() => {
    if (status === "todo") return "To do";
    if (status === "in_progress") return "In progress";
    if (status === "done") return "Completed";
    return "All tasks";
  }, [status]);

  async function saveTask(values) {
    if (dialogTask) await api.patch(`/tasks/${dialogTask.id}`, values);
    else await api.post("/tasks", values);
    setNotice(dialogTask ? "Task updated." : "Task added to your list.");
    setTimeout(() => setNotice(""), 3000);
    await loadTasks({ q: query, status, priority });
  }

  async function changeStatus(task, nextStatus) {
    try {
      await api.patch(`/tasks/${task.id}`, { status: nextStatus });
      setNotice(nextStatus === "done" ? "Nicely done. Task completed!" : "Task status updated.");
      setTimeout(() => setNotice(""), 3000);
      await loadTasks({ q: query, status, priority });
    } catch (error) {
      setPageError(getErrorMessage(error, "Couldn't update the task."));
    }
  }

  async function deleteTask() {
    if (!confirmingDelete) return;
    try {
      await api.delete(`/tasks/${confirmingDelete.id}`);
      setConfirmingDelete(null);
      setNotice("Task deleted.");
      setTimeout(() => setNotice(""), 3000);
      await loadTasks({ q: query, status, priority });
    } catch (error) {
      setConfirmingDelete(null);
      setPageError(getErrorMessage(error, "Couldn't delete the task."));
    }
  }

  const greetingName = user?.full_name?.split(" ")[0] || "there";
  const donePercent = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const hasFilters = Boolean(query || status || priority);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark"><Layers3 size={19} strokeWidth={2.5} /></span>
          <span>momentum<span className="brand-period">.</span></span>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          <a className="side-link active" href="#tasks"><LayoutDashboard size={18} /> Overview</a>
          <a className="side-link" href="#task-list"><ListTodo size={18} /> My tasks <span className="nav-count">{stats.total}</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="focus-card">
            <div className="focus-spark"><Sparkles size={17} /></div>
            <strong>Keep your focus</strong>
            <p>Small steps add up to remarkable things.</p>
            <div className="focus-progress"><span style={{ width: `${donePercent}%` }} /></div>
            <div className="focus-caption">{donePercent}% of tasks complete</div>
          </div>
          <button className="profile-row" type="button" onClick={signOut}>
            <span className="avatar">{greetingName.slice(0, 1).toUpperCase()}</span>
            <span className="profile-text"><strong>{user?.full_name || "Your account"}</strong><small>Personal workspace</small></span>
            <LogOut size={17} className="profile-logout" />
          </button>
        </div>
      </aside>

      <main className="dashboard-main" id="tasks">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-right">
            <span className="today-date"><CalendarDays size={15} />{new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
            <button className="button button-primary top-add" type="button" onClick={() => setDialogTask(null)}><Plus size={17} /> New task</button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <span className="section-kicker"><span className="live-dot" /> YOUR PERSONAL WORKSPACE</span>
              <h1>Good work starts <span>here, {greetingName}.</span></h1>
              <p>Take a breath, get clear on what matters, and make today count.</p>
            </div>
            <div className="welcome-illustration" aria-hidden="true">
              <div className="welcome-illustration-circle"><Sparkles size={24} /></div>
              <span className="illustration-dot dot-one" /><span className="illustration-dot dot-two" />
            </div>
          </section>

          {pageError && <div className="notice notice-error"><AlertCircle size={17} />{pageError}<button type="button" onClick={() => setPageError("")} aria-label="Dismiss"><X size={16} /></button></div>}
          {notice && <div className="notice notice-success"><CheckCircle2 size={17} />{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}

          <section className="stats-grid" aria-label="Task statistics">
            <StatCard label="Total tasks" value={stats.total} note="Across your workspace" icon={ListTodo} tone="violet" />
            <StatCard label="To do" value={stats.todo} note="Ready when you are" icon={Circle} tone="amber" />
            <StatCard label="In progress" value={stats.in_progress} note="You're making moves" icon={Clock3} tone="blue" />
            <StatCard label="Completed" value={stats.done} note={stats.total ? `${donePercent}% of your tasks` : "A fresh start"} icon={CheckCircle2} tone="green" />
          </section>

          <section className="tasks-section" id="task-list">
            <div className="section-heading">
              <div>
                <span className="section-kicker">YOUR PLAN</span>
                <h2>{visibleLabel}<span className="task-total">{stats.total}</span></h2>
              </div>
              <button className="button button-primary section-add" type="button" onClick={() => setDialogTask(null)}><Plus size={17} /> Add task</button>
            </div>

            <div className="task-toolbar">
              <label className="search-box">
                <Search size={17} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks…" aria-label="Search tasks" />
                {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
              </label>
              <span className="toolbar-divider" />
              <span className="filter-label"><SlidersHorizontal size={15} /> Filter</span>
              <label className="filter-select">
                <Filter size={14} />
                <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="">All statuses</option><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Completed</option>
                </select>
              </label>
              <label className="filter-select priority-select">
                <select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
                  <option value="">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option>
                </select>
              </label>
              {hasFilters && <button className="clear-filters" type="button" onClick={() => { setQuery(""); setStatus(""); setPriority(""); }}>Clear all</button>}
            </div>

            {loading ? (
              <div className="loading-state"><LoaderCircle className="spin" size={25} /><span>Getting your workspace ready…</span></div>
            ) : tasks.length ? (
              <div className="task-list">
                {tasks.map((task) => (
                  <TaskCard key={task.id} task={task} onEdit={setDialogTask} onDelete={setConfirmingDelete} onStatusChange={changeStatus} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span className="empty-icon">{hasFilters ? <Search size={23} /> : <CheckCheck size={24} />}</span>
                <h3>{hasFilters ? "No tasks match those filters" : "Your page is clear"}</h3>
                <p>{hasFilters ? "Try a different search or remove a filter." : "Add your first task and turn an idea into a plan."}</p>
                {hasFilters ? (
                  <button className="button button-quiet" type="button" onClick={() => { setQuery(""); setStatus(""); setPriority(""); }}>Clear filters</button>
                ) : (
                  <button className="button button-primary" type="button" onClick={() => setDialogTask(null)}><Plus size={17} /> Create your first task</button>
                )}
              </div>
            )}
          </section>

          {stats.overdue > 0 && (
            <div className="overdue-note"><AlertCircle size={16} /> You have {stats.overdue} overdue {stats.overdue === 1 ? "task" : "tasks"}. A quick review can help you reset your plan.</div>
          )}
          <footer className="dashboard-footer"><span>Made for meaningful progress.</span><span><span className="footer-dot" /> All changes saved</span></footer>
        </div>
      </main>

      {dialogTask !== undefined && (
        <TaskDialog
          key={dialogTask?.id || "new"}
          task={dialogTask}
          onClose={() => setDialogTask(undefined)}
          onSave={saveTask}
        />
      )}
      {confirmingDelete && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setConfirmingDelete(null)}>
          <section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
            <span className="confirm-icon"><Trash2 size={21} /></span>
            <h2 id="delete-title">Delete this task?</h2>
            <p>“{confirmingDelete.title}” will be permanently removed from your workspace.</p>
            <div className="modal-actions">
              <button className="button button-quiet" type="button" onClick={() => setConfirmingDelete(null)}>Keep task</button>
              <button className="button button-danger" type="button" onClick={deleteTask}><Trash2 size={16} /> Delete task</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
