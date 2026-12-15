import Link from "next/link";
import { addDays, monthRange } from "@/lib/time";

function level(m: number) {
  if (m <= 0) return 0;
  if (m < 120) return 1;
  if (m < 240) return 2;
  if (m < 360) return 3;
  if (m < 480) return 4;
  return 5;
}

export default function Heatmap({
  month,
  totals,
  selectedDay,
  today,
}: {
  month: string;
  totals: Map<string, number>;
  selectedDay: string;
  today: string;
}) {
  const r = monthRange(month);
  if (!r) return null;
  const first = new Date(`${r.from}T00:00:00Z`);
  const lead = (first.getUTCDay() + 6) % 7;
  const days: string[] = [];
  for (let d = r.from; d <= r.to; d = addDays(d, 1)) days.push(d);

  return (
    <div className="glass">
      <h2>Calendar <span className="muted">— click a day to see its entries</span></h2>
      <div className="heat" role="grid" aria-label="Hours per day">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="heat-dow">{d}</span>
        ))}
        {Array.from({ length: lead }).map((_, i) => <span key={`b${i}`} />)}
        {days.map((d) => {
          const m = totals.get(d) ?? 0;
          const cls = `heat-cell l${level(m)}${d === selectedDay ? " sel" : ""}${d === today ? " today" : ""}`;
          return (
            <Link key={d} href={`/?month=${month}&day=${d}`} className={cls} title={`${d}: ${m ? `${(m / 60).toFixed(1)}h` : "nothing logged"}`}>
              {Number(d.slice(8))}
            </Link>
          );
        })}
      </div>
      <div className="heat-legend muted">
        Less <span className="heat-cell l0" /><span className="heat-cell l1" /><span className="heat-cell l2" /><span className="heat-cell l3" /><span className="heat-cell l4" /><span className="heat-cell l5" /> More
        {selectedDay && <Link href={`/?month=${month}`} className="chip">Clear day filter</Link>}
      </div>
    </div>
  );
}
