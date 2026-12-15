/** Parses quick-add text like "DEV 1h30 fixed header bug". Pure function. */
export type QuickResult =
  | { ok: true; projectId: string; minutes: number; task: string }
  | { ok: false; message: string };

const DURATION = /^(?:(\d+(?:\.\d+)?)h(?:(\d{1,2})m?)?|(\d+)m(?:in)?|(\d+):(\d{2}))$/i;

export function parseDuration(tok: string): number | null {
  const m = DURATION.exec(tok);
  if (!m) return null;
  if (m[1] !== undefined) return Math.round(Number(m[1]) * 60 + Number(m[2] ?? 0));
  if (m[3] !== undefined) return Number(m[3]);
  return Number(m[4]) * 60 + Number(m[5]);
}

export function parseQuick(text: string, projects: { id: string; name: string }[]): QuickResult {
  const toks = text.trim().split(/\s+/).filter(Boolean);
  if (toks.length < 2) return { ok: false, message: "Use: PROJECT TIME task — e.g. DEV 1h30 fixed header bug" };

  for (let n = Math.min(4, toks.length - 1); n >= 1; n--) {
    const name = toks.slice(0, n).join(" ").toLowerCase();
    const project = projects.find((p) => p.name.toLowerCase() === name);
    if (!project) continue;
    const minutes = parseDuration(toks[n]);
    if (minutes === null) return { ok: false, message: `Couldn't read the time “${toks[n]}”. Try 45m, 1h, 1h30 or 1.5h.` };
    if (minutes < 1 || minutes > 1440) return { ok: false, message: "Time must be between 1 minute and 24 hours." };
    return { ok: true, projectId: project.id, minutes, task: toks.slice(n + 1).join(" ").slice(0, 500) };
  }
  return { ok: false, message: `No project named “${toks[0]}”. Names are not case-sensitive.` };
}
