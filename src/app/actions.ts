"use server";

import { revalidatePath } from "next/cache";
import { endAdminSession, isAdmin, pinMatches, startAdminSession } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { pickColor } from "@/lib/data";

export type FormState = { ok: boolean; message: string };

const UUID = /^[0-9a-f-]{36}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const uuid = (f: FormData, k: string) => {
  const v = str(f, k, 40);
  return UUID.test(v) ? v : "";
};
function minutesFrom(f: FormData) {
  return Math.round(Number(f.get("hours") || 0) * 60 + Number(f.get("minutes") || 0));
}
const refresh = () => revalidatePath("/", "layout");

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const pin = String(form.get("pin") ?? "");
  // Slow down brute force attempts.
  await new Promise((r) => setTimeout(r, 800));
  if (!pinMatches(pin)) return { ok: false, message: "Incorrect PIN." };
  await startAdminSession();
  refresh();
  return { ok: true, message: "" };
}

export async function logout() {
  await endAdminSession();
  refresh();
}

/* ---------- projects & sections ---------- */

/** Finds or creates a project inside a section. Returns its id. */
async function ensureProject(name: string, groupId: string | null): Promise<{ id?: string; error?: string }> {
  const existing = await db().from("projects").select("id").eq("name", name).maybeSingle();
  if (existing.data) return { id: existing.data.id };
  const { count } = await db().from("projects").select("id", { count: "exact", head: true });
  const { data, error } = await db()
    .from("projects")
    .insert({ name, group_id: groupId, color: pickColor(count ?? 0) })
    .select("id")
    .single();
  if (error) return { error: error.message };
  return { id: data.id };
}

export async function addGroup(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(form, "name", 60);
  const first = str(form, "first_project", 80) || name;
  if (!name) return { ok: false, message: "Give the section a name." };

  const { count } = await db().from("project_groups").select("id", { count: "exact", head: true });
  const g = await db()
    .from("project_groups")
    .insert({ name, color: pickColor(count ?? 0), sort_order: 100 + (count ?? 0) })
    .select("id")
    .single();
  if (g.error)
    return { ok: false, message: g.error.code === "23505" ? "A section with that name already exists." : g.error.message };

  const p = await ensureProject(first, g.data.id);
  if (p.error) return { ok: false, message: p.error };
  refresh();
  return { ok: true, message: `Section “${name}” created. It is now in the project drop-down.` };
}

export async function addProject(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(form, "name", 80);
  const groupId = uuid(form, "group_id");
  if (!name || !groupId) return { ok: false, message: "Enter a name and choose a section." };
  const dup = await db().from("projects").select("id").eq("name", name).maybeSingle();
  if (dup.data) return { ok: false, message: "A project with that name already exists." };
  const p = await ensureProject(name, groupId);
  if (p.error) return { ok: false, message: p.error };
  refresh();
  return { ok: true, message: `Project “${name}” added.` };
}

export async function moveProject(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  const groupId = uuid(form, "group_id");
  if (!id || !groupId) return;
  await db().from("projects").update({ group_id: groupId }).eq("id", id);
  refresh();
}

export async function renameProject(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  const name = str(form, "name", 80);
  if (!id || !name) return;
  await db().from("projects").update({ name }).eq("id", id);
  refresh();
}

export async function renameGroup(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  const name = str(form, "name", 60);
  if (!id || !name) return;
  await db().from("project_groups").update({ name }).eq("id", id);
  refresh();
}

/** Hides a project from the drop-down. Its past entries are kept. */
export async function archiveProject(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  if (!id) return;
  await db().from("projects").update({ is_active: false }).eq("id", id);
  refresh();
}

/* ---------- daily log entries ---------- */

export async function addEntry(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();

  const date = str(form, "date", 10);
  const task = str(form, "task");
  const minutes = minutesFrom(form);
  let projectId = uuid(form, "project_id");
  const newProject = str(form, "new_project", 80);

  if (!DATE.test(date)) return { ok: false, message: "Pick a valid date." };
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440)
    return { ok: false, message: "Time must be between 1 minute and 24 hours." };

  if (newProject) {
    const p = await ensureProject(newProject, uuid(form, "new_group_id") || null);
    if (p.error) return { ok: false, message: p.error };
    projectId = p.id!;
  }
  if (!projectId) return { ok: false, message: "Select a project or enter a new one." };

  const { error } = await db()
    .from("time_entries")
    .insert({ log_date: date, project_id: projectId, task, minutes, best: form.get("best") === "on" });
  if (error) return { ok: false, message: error.message };

  refresh();
  return { ok: true, message: "Entry saved." };
}

export async function updateEntry(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  const date = str(form, "date", 10);
  const projectId = uuid(form, "project_id");
  const minutes = minutesFrom(form);
  if (!id || !DATE.test(date) || !projectId || minutes < 1 || minutes > 1440) return;
  await db()
    .from("time_entries")
    .update({ log_date: date, project_id: projectId, task: str(form, "task"), minutes, estimated: false, best: form.get("best") === "on" })
    .eq("id", id);
  refresh();
}

export async function deleteEntry(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  if (!id) return;
  await db().from("time_entries").delete().eq("id", id);
  refresh();
}

export async function toggleBestEntry(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  if (!id) return;
  await db().from("time_entries").update({ best: form.get("best") !== "true" }).eq("id", id);
  refresh();
}

/* ---------- pending tasks ---------- */

export async function addPending(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const title = str(form, "title", 300);
  const due = str(form, "due_date", 10);
  if (!title) return { ok: false, message: "Describe the pending task." };
  if (due && !DATE.test(due)) return { ok: false, message: "Invalid due date." };
  const { error } = await db().from("pending_tasks").insert({
    title,
    notes: str(form, "notes", 1000),
    project_id: uuid(form, "project_id") || null,
    due_date: due || null,
    best: form.get("best") === "on",
  });
  if (error) return { ok: false, message: error.message };
  refresh();
  return { ok: true, message: "Pending task added. You'll be reminded until it's done." };
}

export async function updatePending(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  const title = str(form, "title", 300);
  const due = str(form, "due_date", 10);
  if (!id || !title || (due && !DATE.test(due))) return;
  await db()
    .from("pending_tasks")
    .update({
      title,
      notes: str(form, "notes", 1000),
      project_id: uuid(form, "project_id") || null,
      due_date: due || null,
      best: form.get("best") === "on",
    })
    .eq("id", id);
  refresh();
}

export async function setPendingDone(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  if (!id) return;
  const done = form.get("done") === "true";
  await db()
    .from("pending_tasks")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  refresh();
}

export async function toggleBestPending(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  if (!id) return;
  await db().from("pending_tasks").update({ best: form.get("best") !== "true" }).eq("id", id);
  refresh();
}

export async function deletePending(form: FormData) {
  await requireAdmin();
  const id = uuid(form, "id");
  if (!id) return;
  await db().from("pending_tasks").delete().eq("id", id);
  refresh();
}
