import { deleteEntry, toggleBestEntry, updateEntry } from "@/app/actions";
import type { Entry, Group } from "@/lib/data";
import { fmtDate, fmtMinutes } from "@/lib/time";
import ProjectSelect from "./ProjectSelect";

export default function LogList({
  entries,
  readOnly,
  groups = [],
  title = "Daily log",
}: {
  entries: Entry[];
  readOnly: boolean;
  groups?: Group[];
  title?: string;
}) {
  const byDate = new Map<string, Entry[]>();
  for (const e of entries) byDate.set(e.log_date, [...(byDate.get(e.log_date) ?? []), e]);

  return (
    <section className="glass">
      <h2>{title}</h2>
      {entries.length === 0 && <p className="muted">Nothing logged for this period.</p>}
      {[...byDate.entries()].map(([date, list]) => (
        <div key={date} className="day">
          <div className="day-head">
            <strong>{fmtDate(date)}</strong>
            <span className="muted">{fmtMinutes(list.reduce((a, e) => a + e.minutes, 0))}</span>
          </div>
          <ul>
            {list.map((e) => (
              <li key={e.id}>
                <div className="entry-line">
                  <span className="dot" style={{ background: e.project.color }} />
                  <span className="proj">
                    {e.best && <span title="Best of the Best">⭐ </span>}
                    {e.project.name}
                    <small className="sect">{e.project.group_name}</small>
                  </span>
                  <span className="task">{e.task}</span>
                  <span className="time" title={e.estimated ? "Estimated (no duration was written)" : undefined}>
                    {e.estimated ? "~" : ""}{fmtMinutes(e.minutes)}
                  </span>
                  {!readOnly && (
                    <span className="actions noprint">
                      <form action={toggleBestEntry}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="best" value={String(e.best)} />
                        <button className="icon star" aria-label="Toggle Best of the Best" title="Best of the Best">
                          {e.best ? "★" : "☆"}
                        </button>
                      </form>
                      <form action={deleteEntry}>
                        <input type="hidden" name="id" value={e.id} />
                        <button className="icon danger" aria-label="Delete entry" title="Delete">🗑</button>
                      </form>
                    </span>
                  )}
                </div>
                {!readOnly && (
                  <details className="edit noprint">
                    <summary>Edit / move to another project</summary>
                    <form action={updateEntry} className="grid edit-grid">
                      <input type="hidden" name="id" value={e.id} />
                      <label>Date<input type="date" name="date" defaultValue={e.log_date} required /></label>
                      <label>Project<ProjectSelect groups={groups} defaultValue={e.project.id} /></label>
                      <label className="wide">Task<input name="task" defaultValue={e.task} maxLength={500} /></label>
                      <label>Hours<input type="number" name="hours" min={0} max={24} defaultValue={Math.floor(e.minutes / 60)} /></label>
                      <label>Minutes<input type="number" name="minutes" min={0} max={59} defaultValue={e.minutes % 60} /></label>
                      <label className="check"><input type="checkbox" name="best" defaultChecked={e.best} /> ⭐ Best of the Best</label>
                      <div><button className="primary">Save changes</button></div>
                    </form>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
