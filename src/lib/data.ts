import { db } from "./supabase";
import { monthRange, todayISO } from "./time";

export type Project = {
  id: string;
  name: string;
  color: string;
  group_id: string | null;
  group_name: string;
};
export type Group = { id: string; name: string; color: string; projects: Project[] };
export type Entry = {
  id: string;
  log_date: string;
  task: string;
  minutes: number;
  estimated: boolean;
  project: Project;
};
export type Recur = "daily" | "weekly" | "monthly";
export type Pending = {
  id: string;
  title: string;
  notes: string;
  due_date: string | null;
  done: boolean;
  done_at: string | null;
  recur: Recur | null;
  project: Project | null;
};

const PALETTE = ["#7c9cff", "#5eead4", "#f9a8d4", "#fcd34d", "#a78bfa", "#fb923c", "#86efac", "#67e8f9"];

export function pickColor(index: number) {
  return PALETTE[index % PALETTE.length];
}

type ProjectRow = {
  id: string;
  name: string;
  color: string;
  group_id: string | null;
  project_groups: { name: string } | { name: string }[] | null;
};

function toProject(r: ProjectRow | null | undefined): Project | null {
  if (!r) return null;
  const g = Array.isArray(r.project_groups) ? r.project_groups[0] : r.project_groups;
  return { id: r.id, name: r.name, color: r.color, group_id: r.group_id, group_name: g?.name ?? "General" };
}

const PROJECT_COLS = "id,name,color,group_id,project_groups(name)";

/** True once supabase/schema.sql (v1–v3) has been run. Uses real selects: HEAD requests hide errors. */
export async function schemaReady(): Promise<boolean> {
  const checks = await Promise.all([
    db().from("project_groups").select("id").limit(1),
    db().from("projects").select("group_id").limit(1),
    db().from("pending_tasks").select("id,recur").limit(1),
    db().from("push_subscriptions").select("endpoint").limit(1),
  ]);
  return checks.every((c) => !c.error);
}

/** Sections with their active projects, in display order. */
export async function getGroups(): Promise<Group[]> {
  const [g, p] = await Promise.all([
    db().from("project_groups").select("id,name,color").order("sort_order").order("name"),
    db().from("projects").select(PROJECT_COLS).eq("is_active", true).order("name"),
  ]);
  if (g.error) throw new Error(g.error.message);
  if (p.error) throw new Error(p.error.message);
  const groups: Group[] = (g.data ?? []).map((x) => ({ ...x, projects: [] }));
  let orphan: Group | null = null;
  for (const row of (p.data ?? []) as unknown as ProjectRow[]) {
    const proj = toProject(row)!;
    let target = groups.find((x) => x.id === row.group_id);
    if (!target) {
      orphan ??= { id: "", name: "Unsorted", color: "#94a3b8", projects: [] };
      target = orphan;
    }
    target.projects.push(proj);
  }
  if (orphan) groups.push(orphan);
  return groups;
}

type EntryRow = {
  id: string;
  log_date: string;
  task: string;
  minutes: number;
  estimated: boolean | null;
  projects: unknown;
};

function toEntry(r: EntryRow): Entry {
  const p = Array.isArray(r.projects) ? r.projects[0] : r.projects;
  return {
    id: r.id,
    log_date: r.log_date,
    task: r.task,
    minutes: r.minutes,
    estimated: !!r.estimated,
    project: toProject(p as ProjectRow)!,
  };
}

/** Entries between two dates inclusive (null = no bound). Pages through PostgREST's 1000-row cap. */
export async function getEntriesRange(from: string | null, to: string | null): Promise<Entry[]> {
  const out: Entry[] = [];
  const size = 1000;
  for (let start = 0; ; start += size) {
    let q = db()
      .from("time_entries")
      .select(`id,log_date,task,minutes,estimated,projects(${PROJECT_COLS})`)
      .order("log_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(start, start + size - 1);
    if (from) q = q.gte("log_date", from);
    if (to) q = q.lte("log_date", to);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    out.push(...(data ?? []).map((r) => toEntry(r as EntryRow)));
    if (!data || data.length < size) break;
  }
  return out;
}

/** month = "YYYY-MM" or "all". */
export async function getEntries(month: string): Promise<Entry[]> {
  const range = month === "all" ? null : monthRange(month);
  return getEntriesRange(range?.from ?? null, range?.to ?? null);
}

/** Total minutes per day between two dates. */
export async function getDayTotals(from: string, to: string): Promise<Map<string, number>> {
  const { data, error } = await db().from("time_entries").select("log_date,minutes").gte("log_date", from).lte("log_date", to).limit(5000);
  if (error) throw new Error(error.message);
  const m = new Map<string, number>();
  for (const r of data ?? []) m.set(r.log_date, (m.get(r.log_date) ?? 0) + r.minutes);
  return m;
}

export type EntryFilter = { q?: string; section?: string; project?: string; from?: string; to?: string };

export function filterEntries(entries: Entry[], f: EntryFilter): Entry[] {
  const q = f.q?.toLowerCase();
  return entries.filter(
    (e) =>
      (!q || e.task.toLowerCase().includes(q) || e.project.name.toLowerCase().includes(q)) &&
      (!f.section || e.project.group_name === f.section) &&
      (!f.project || e.project.id === f.project) &&
      (!f.from || e.log_date >= f.from) &&
      (!f.to || e.log_date <= f.to),
  );
}

export async function getPending(): Promise<Pending[]> {
  const { data, error } = await db()
    .from("pending_tasks")
    .select(`id,title,notes,due_date,done,done_at,recur,projects(${PROJECT_COLS})`)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => {
    const p = Array.isArray(r.projects) ? r.projects[0] : r.projects;
    return {
      id: r.id,
      title: r.title,
      notes: r.notes,
      due_date: r.due_date,
      done: r.done,
      done_at: r.done_at,
      recur: (r.recur as Recur | null) ?? null,
      project: toProject(p as unknown as ProjectRow | null),
    };
  });
}

export async function countOpenPending(): Promise<{ open: number; overdue: number; dueToday: number }> {
  const { data, error } = await db().from("pending_tasks").select("due_date").eq("done", false);
  if (error) throw new Error(error.message);
  const today = todayISO();
  let overdue = 0;
  let dueToday = 0;
  for (const r of data ?? []) {
    if (r.due_date && r.due_date < today) overdue++;
    else if (r.due_date === today) dueToday++;
  }
  return { open: data?.length ?? 0, overdue, dueToday };
}

export function summarize(entries: Entry[]) {
  const byProject = new Map<string, { project: Project; minutes: number }>();
  const byDay = new Map<string, number>();
  let total = 0;
  for (const e of entries) {
    total += e.minutes;
    byDay.set(e.log_date, (byDay.get(e.log_date) ?? 0) + e.minutes);
    const cur = byProject.get(e.project.id);
    if (cur) cur.minutes += e.minutes;
    else byProject.set(e.project.id, { project: e.project, minutes: e.minutes });
  }
  const projects = [...byProject.values()].sort((a, b) => b.minutes - a.minutes);

  const byGroup = new Map<string, { name: string; minutes: number; projects: typeof projects }>();
  for (const p of projects) {
    const key = p.project.group_name;
    const g = byGroup.get(key) ?? { name: key, minutes: 0, projects: [] };
    g.minutes += p.minutes;
    g.projects.push(p);
    byGroup.set(key, g);
  }
  const groups = [...byGroup.values()].sort((a, b) => b.minutes - a.minutes);

  const days = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return {
    total,
    daysLogged: byDay.size,
    avgPerDay: byDay.size ? Math.round(total / byDay.size) : 0,
    projects,
    groups,
    days,
  };
}
