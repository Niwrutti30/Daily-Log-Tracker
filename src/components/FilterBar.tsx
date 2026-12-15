import Link from "next/link";
import type { EntryFilter, Group } from "@/lib/data";
import ProjectSelect from "./ProjectSelect";

export default function FilterBar({ groups, month, f, active }: { groups: Group[]; month: string; f: EntryFilter; active: boolean }) {
  return (
    <form method="get" action="/" className="glass filter noprint">
      <input type="hidden" name="month" value={month} />
      <label className="grow">
        <span className="lbl">🔎 Search</span>
        <input name="q" defaultValue={f.q ?? ""} placeholder="Search tasks or projects" maxLength={100} />
      </label>
      <label>
        <span className="lbl">Section</span>
        <select name="section" defaultValue={f.section ?? ""}>
          <option value="">All sections</option>
          {groups.map((g) => <option key={g.id || g.name} value={g.name}>{g.name}</option>)}
        </select>
      </label>
      <label>
        <span className="lbl">Project</span>
        <ProjectSelect groups={groups} name="project" required={false} placeholder="All projects" defaultValue={f.project ?? ""} />
      </label>
      <label>
        <span className="lbl">From</span>
        <input type="date" name="from" defaultValue={f.from ?? ""} />
      </label>
      <label>
        <span className="lbl">To</span>
        <input type="date" name="to" defaultValue={f.to ?? ""} />
      </label>
      <div className="filter-actions">
        <button className="primary">Filter</button>
        {active && <Link href={`/?month=${month}`} className="chip">Clear</Link>}
      </div>
    </form>
  );
}
