import Link from "next/link";
import { getEntriesRange, getPending, summarize, type Entry } from "@/lib/data";
import { addDays, fmtDate, fmtHours, fmtMinutes, fmtShort, todayISO, weekStart } from "@/lib/time";
import PendingSummary from "./PendingSummary";
import PrintButton from "./PrintButton";

export default async function WeeklySummary({ week, basePath, backHref }: { week: string; basePath: string; backHref: string }) {
  const from = weekStart(week);
  const to = addDays(from, 6);
  const [entries, tasks] = await Promise.all([getEntriesRange(from, to), getPending()]);
  const s = summarize(entries);
  const completed = tasks.filter((t) => t.done && t.done_at && t.done_at.slice(0, 10) >= from && t.done_at.slice(0, 10) <= to);

  const byDay = new Map<string, Entry[]>();
  for (const e of [...entries].reverse()) byDay.set(e.log_date, [...(byDay.get(e.log_date) ?? []), e]);

  const thisWeek = weekStart(todayISO());
  return (
    <>
      <div className="period noprint">
        <Link href={`${basePath}?week=${addDays(from, -7)}`} className="chip">← Previous week</Link>
        <Link href={`${basePath}?week=${thisWeek}`} className={from === thisWeek ? "chip active" : "chip"}>This week</Link>
        {from < thisWeek && <Link href={`${basePath}?week=${addDays(from, 7)}`} className="chip">Next week →</Link>}
        <Link href={backHref} className="chip">Back to log</Link>
        <PrintButton />
      </div>

      <section className="glass">
        <h2>Week of {fmtShort(from)} – {fmtShort(to)} {to.slice(0, 4)}</h2>
        <div className="stats">
          <div className="stat"><span className="muted">Total hours</span><strong>{fmtHours(s.total)}</strong></div>
          <div className="stat"><span className="muted">Days logged</span><strong>{s.daysLogged}</strong></div>
          <div className="stat"><span className="muted">Avg / day</span><strong>{fmtMinutes(s.avgPerDay)}</strong></div>
          <div className="stat"><span className="muted">Tasks completed</span><strong>{completed.length}</strong></div>
        </div>
      </section>

      <section className="glass">
        <h2>Time by section &amp; project</h2>
        {s.total === 0 && <p className="muted">No entries this week.</p>}
        {s.groups.map((g) => (
          <div key={g.name} className="sum-group">
            <div className="bar-head"><strong>{g.name}</strong><span>{fmtMinutes(g.minutes)} · {Math.round((g.minutes / s.total) * 100)}%</span></div>
            <ul className="sum-projects">
              {g.projects.map((p) => (
                <li key={p.project.id}><span className="dot" style={{ background: p.project.color }} />{p.project.name}<span className="muted">{fmtMinutes(p.minutes)}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="glass">
        <h2>Day by day</h2>
        {[...byDay.entries()].map(([d, list]) => (
          <div key={d} className="day">
            <div className="day-head"><strong>{fmtDate(d)}</strong><span className="muted">{fmtMinutes(list.reduce((a, e) => a + e.minutes, 0))}</span></div>
            <ul>
              {list.map((e) => (
                <li key={e.id}>
                  <div className="entry-line">
                    <span className="dot" style={{ background: e.project.color }} />
                    <span className="proj">{e.project.name}</span>
                    <span className="task">{e.task}</span>
                    <span className="time">{fmtMinutes(e.minutes)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {completed.length > 0 && (
        <section className="glass">
          <h2>Completed this week</h2>
          <ul className="plist">
            {completed.map((t) => (
              <li key={t.id} className="ptask done"><div className="ptitle"><strong>✓ {t.title}</strong><span className="muted">{t.project?.name ?? "No project"}</span></div></li>
            ))}
          </ul>
        </section>
      )}

      <PendingSummary tasks={tasks} title="Still pending" />
    </>
  );
}
