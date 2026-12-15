import type { Pending } from "@/lib/data";
import { daysUntil, fmtDate } from "@/lib/time";

export default function PendingSummary({ tasks, title = "Pending tasks" }: { tasks: Pending[]; title?: string }) {
  const open = tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.due_date && daysUntil(t.due_date) < 0).length;
  return (
    <section className="glass">
      <h2>{title} <span className="muted">({open.length} open{overdue ? ` · ${overdue} overdue` : ""})</span></h2>
      {open.length === 0 && <p className="muted">Nothing pending.</p>}
      <ul className="plist">
        {open.map((t) => {
          const late = t.due_date && daysUntil(t.due_date) < 0;
          return (
            <li key={t.id} className="ptask">
              <div className="entry-line" style={{ gridTemplateColumns: "1fr auto" }}>
                <div className="ptitle">
                  <strong>{t.title}</strong>
                  <span className="muted">{t.project ? `${t.project.name} · ${t.project.group_name}` : "No project"}</span>
                </div>
                <span className={late ? "pill hot" : "pill"}>{t.due_date ? (late ? "Overdue · " : "Due ") + fmtDate(t.due_date) : "No due date"}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
