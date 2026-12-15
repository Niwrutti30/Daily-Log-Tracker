import { completeAndLog, deletePending, setPendingDone, updatePending } from "@/app/actions";
import type { Group, Pending } from "@/lib/data";
import { daysUntil, fmtDate, todayISO } from "@/lib/time";
import ProjectSelect from "./ProjectSelect";

function dueLabel(due: string | null) {
  if (!due) return { text: "No due date", cls: "" };
  const d = daysUntil(due);
  if (d < 0) return { text: `Overdue by ${-d} day${d === -1 ? "" : "s"}`, cls: "hot" };
  if (d === 0) return { text: "Due today", cls: "warn" };
  if (d === 1) return { text: "Due tomorrow", cls: "warn" };
  return { text: `Due ${fmtDate(due)}`, cls: "" };
}

function Item({ t, groups }: { t: Pending; groups: Group[] }) {
  const due = t.done ? null : dueLabel(t.due_date);
  return (
    <li className={t.done ? "ptask done" : "ptask"}>
      <div className="entry-line">
        <form action={setPendingDone}>
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="done" value={String(!t.done)} />
          <button className={t.done ? "tick on" : "tick"} aria-label={t.done ? "Reopen task" : "Mark as done"} title={t.done ? "Reopen" : "Mark as done"}>
            {t.done ? "✓" : ""}
          </button>
        </form>
        <div className="ptitle">
          <strong>{t.title}</strong>
          <span className="muted">
            {t.project ? `${t.project.name} · ${t.project.group_name}` : "No project"}
            {t.recur && ` · ↻ ${t.recur}`}
            {t.notes && ` — ${t.notes}`}
          </span>
        </div>
        {due ? (
          <span className={`pill ${due.cls}`}>{due.text}</span>
        ) : (
          <span className="pill">Done {t.done_at ? fmtDate(t.done_at.slice(0, 10)) : ""}</span>
        )}
        <span className="actions">
          <form action={deletePending}>
            <input type="hidden" name="id" value={t.id} />
            <button className="icon danger" aria-label="Delete task" title="Delete">🗑</button>
          </form>
        </span>
      </div>
      {!t.done && (
        <details className="edit">
          <summary>✓ Done &amp; log time</summary>
          <form action={completeAndLog} className="grid edit-grid">
            <input type="hidden" name="id" value={t.id} />
            <label>Date<input type="date" name="date" defaultValue={todayISO()} required /></label>
            <label>Project<ProjectSelect groups={groups} defaultValue={t.project?.id ?? ""} /></label>
            <label>Hours<input type="number" name="hours" min={0} max={24} defaultValue={0} /></label>
            <label>Minutes<input type="number" name="minutes" min={0} max={59} defaultValue={30} /></label>
            <div><button className="primary">Mark done &amp; add to log</button></div>
          </form>
        </details>
      )}
      <details className="edit">
        <summary>Edit</summary>
        <form action={updatePending} className="grid edit-grid">
          <input type="hidden" name="id" value={t.id} />
          <label className="wide">Task<input name="title" defaultValue={t.title} maxLength={300} required /></label>
          <label>Project<ProjectSelect groups={groups} required={false} placeholder="No project" defaultValue={t.project?.id ?? ""} /></label>
          <label>Due date<input type="date" name="due_date" defaultValue={t.due_date ?? ""} /></label>
          <label>Repeat
            <select name="recur" defaultValue={t.recur ?? ""}>
              <option value="">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          <label className="wide">Notes<input name="notes" defaultValue={t.notes} maxLength={1000} /></label>
          <div><button className="primary">Save changes</button></div>
        </form>
      </details>
    </li>
  );
}

export default function PendingList({ tasks, groups }: { tasks: Pending[]; groups: Group[] }) {
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done).sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));
  return (
    <>
      <section className="glass">
        <h2>Open <span className="muted">({open.length})</span></h2>
        {open.length === 0 && <p className="muted">All caught up — nothing pending. 🎉</p>}
        <ul className="plist">{open.map((t) => <Item key={t.id} t={t} groups={groups} />)}</ul>
      </section>
      <section className="glass">
        <h2>Completed <span className="muted">({done.length})</span></h2>
        {done.length === 0 && <p className="muted">Completed tasks appear here. You can edit, reopen or delete them.</p>}
        <ul className="plist">{done.map((t) => <Item key={t.id} t={t} groups={groups} />)}</ul>
      </section>
    </>
  );
}
