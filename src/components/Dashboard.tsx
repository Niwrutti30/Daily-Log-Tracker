import { summarize, type Entry } from "@/lib/data";
import { fmtHours, fmtMinutes } from "@/lib/time";

const SECTION_COLORS: Record<string, string> = {
  Dynamism: "#7c9cff",
  "Kith Email Template": "#f9a8d4",
  WordPress: "#5eead4",
  ORO: "#fcd34d",
  General: "#a78bfa",
};
const FALLBACK = ["#fb923c", "#86efac", "#67e8f9", "#f87171", "#c4b5fd"];

export default function Dashboard({ entries }: { entries: Entry[] }) {
  const s = summarize(entries);
  const days = s.days.slice(-31);
  const maxDay = Math.max(1, ...days.map(([, m]) => m));

  const colored = s.groups.map((g, i) => ({ ...g, color: SECTION_COLORS[g.name] ?? FALLBACK[i % FALLBACK.length] }));
  const stops = colored.map((g, i) => {
    const before = colored.slice(0, i).reduce((a, x) => a + x.minutes, 0);
    return `${g.color} ${(before / s.total) * 100}% ${((before + g.minutes) / s.total) * 100}%`;
  });

  return (
    <section className="dash">
      <div className="stats">
        <Stat label="Total hours" value={fmtHours(s.total)} />
        <Stat label="Days logged" value={String(s.daysLogged)} />
        <Stat label="Avg / day" value={fmtMinutes(s.avgPerDay)} />
        <Stat label="Projects" value={String(s.projects.length)} />
      </div>

      <div className="two">
        <div className="glass">
          <h2>Time by project</h2>
          {s.total === 0 && <p className="muted">No entries for this period.</p>}
          {s.total > 0 && (
            <>
              <div className="donut-wrap">
                <div className="donut" style={{ background: `conic-gradient(${stops.join(", ")})` }} role="img" aria-label="Share of time by section">
                  <div className="donut-hole"><strong>{fmtHours(s.total)}</strong><span>hours</span></div>
                </div>
                <ul className="legend">
                  {colored.map((g) => (
                    <li key={g.name}>
                      <span className="dot" style={{ background: g.color }} />
                      <span>{g.name}</span>
                      <strong>{Math.round((g.minutes / s.total) * 100)}%</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="sections">
                {colored.map((g, i) => (
                  <details key={g.name} open={i === 0}>
                    <summary>
                      <span className="dot" style={{ background: g.color }} />
                      <span className="sname">{g.name}</span>
                      <span className="muted">{fmtMinutes(g.minutes)}</span>
                    </summary>
                    <ul className="bars">
                      {g.projects.map((p) => (
                        <li key={p.project.id}>
                          <div className="bar-head">
                            <span>{p.project.name}</span>
                            <span className="muted">{fmtMinutes(p.minutes)} · {Math.round((p.minutes / s.total) * 100)}%</span>
                          </div>
                          <div className="track">
                            <div className="fill" style={{ width: `${(p.minutes / g.minutes) * 100}%`, background: p.project.color }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="glass">
          <h2>Daily hours</h2>
          {days.length === 0 && <p className="muted">No entries for this period.</p>}
          <div className="cols" role="img" aria-label="Hours logged per day">
            {days.map(([d, m]) => (
              <div key={d} className="col" title={`${d}: ${fmtMinutes(m)}`}>
                <div className="colbar" style={{ height: `${(m / maxDay) * 100}%` }} />
                <span>{d.slice(8)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
