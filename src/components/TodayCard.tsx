import { fmtMinutes } from "@/lib/time";

export default function TodayCard({
  todayMinutes,
  weekMinutes,
  dayTarget,
  weekTarget,
}: {
  todayMinutes: number;
  weekMinutes: number;
  dayTarget: number;
  weekTarget: number;
}) {
  const pct = (m: number, t: number) => Math.min(100, Math.round((m / t) * 100));
  return (
    <div className="glass today">
      <h2>Today at a glance</h2>
      <div className="today-grid">
        <Meter label="Today" minutes={todayMinutes} target={dayTarget} pct={pct(todayMinutes, dayTarget)} />
        <Meter label="This week" minutes={weekMinutes} target={weekTarget} pct={pct(weekMinutes, weekTarget)} />
      </div>
    </div>
  );
}

function Meter({ label, minutes, target, pct }: { label: string; minutes: number; target: number; pct: number }) {
  const left = Math.max(0, target - minutes);
  return (
    <div className="meter">
      <div className="bar-head">
        <strong>{label}</strong>
        <span className="muted">{fmtMinutes(minutes)} / {fmtMinutes(target)}</span>
      </div>
      <div className="track big"><div className={pct >= 100 ? "fill done" : "fill"} style={{ width: `${pct}%`, background: pct >= 100 ? "var(--ok)" : "linear-gradient(90deg,#6d8dff,#a06bff)" }} /></div>
      <span className="muted">{pct >= 100 ? "Target reached 🎉" : `${fmtMinutes(left)} to go · ${pct}%`}</span>
    </div>
  );
}
