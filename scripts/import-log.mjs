// Imports the old Google-Sheet "Daily Log" export into Supabase.
//
//   node scripts/import-log.mjs <file.csv>             -> dry run, prints a report, writes scripts/data/review.csv
//   node scripts/import-log.mjs <file.csv> --commit    -> replaces previous imported rows and inserts
//
// Time rules: explicit durations in the text are used as written. Entries without a
// duration get an equal share of the rest of an 8-hour day and are flagged estimated.
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const WORKDAY = 480;
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const commit = args.includes("--commit");
if (!file) {
  console.error("Usage: node scripts/import-log.mjs <file.csv> [--commit]");
  process.exit(1);
}

// ---------- CSV ----------
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false, line = 1, rowLine = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else { if (c === "\n") line++; cell += c; }
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push({ cells: row, line: rowLine });
      row = []; cell = ""; line++; rowLine = line;
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push({ cells: row, line: rowLine }); }
  return rows;
}

// ---------- dates ----------
const DATE_RE = /(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{4,5})/;
const ymd = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const toDays = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;
function valid(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** Resolve an ambiguous written date using the previous date (the sheet is chronological). */
function resolveDate(a, b, yRaw, prev) {
  const prevY = prev ? Number(prev.slice(0, 4)) : Number(yRaw.slice(-4));
  const years = [...new Set([Number(yRaw.replace(/^0+/, "").slice(0, 4)), prevY, prevY + 1])];
  const cands = [];
  for (const y of years) {
    if (valid(y, b, a)) cands.push({ iso: ymd(y, b, a), dayFirst: true, yearGiven: y === years[0] });
    if (valid(y, a, b)) cands.push({ iso: ymd(y, a, b), dayFirst: false, yearGiven: y === years[0] });
  }
  if (!cands.length) return null;
  if (!prev) return { ...cands[0], flag: "" };
  const p = toDays(prev);
  const score = (c) => {
    const diff = toDays(c.iso) - p;
    return (diff >= 0 ? diff : 3000 - diff) + (c.dayFirst ? 0 : 0.5) + (c.yearGiven ? 0 : 0.25);
  };
  cands.sort((x, y) => score(x) - score(y));
  const best = cands[0];
  const diff = toDays(best.iso) - p;
  const flag = diff < 0 || diff > 60 ? "date-out-of-sequence" : "";
  return { ...best, flag };
}

// ---------- durations ----------
function duration(text) {
  const t = text.replace(/\d{1,2}:\d{2}\s*(?:am|pm)/gi, " "); // clock times in meetings, e.g. "6:15 PM"
  const hm = /(\d{1,2}):(\d{2})\s*(?:hrs?|hours?)\b/i.exec(t);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
  let total = 0, found = false;
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*(?:hrs?|hours?)\b/gi)) { total += Math.round(parseFloat(m[1]) * 60); found = true; }
  for (const m of t.matchAll(/(\d+)\s*(?:mins?|minutes?)\b/gi)) { total += Number(m[1]); found = true; }
  return found && total > 0 && total <= 720 ? total : null;
}

// ---------- projects (grouped by ticket prefix, plus named buckets) ----------
const PREFIXES = new Set(["CON", "JC", "KC", "OC", "DEV", "DYN", "DES", "MAR"]);
const NAMED = [
  [/\bon\s+(?:short\s+)?leave\b|\bholiday\b|\bday off\b/i, "Leave"],
  [/bing\s*o+f+l*i*ne|bing\s*off/i, "Bing Offline Conversion"],
  [/email template|klaviyo|email marketing|newsletter/i, "Email Marketing"],
  [/roof|keyto|construction|nagvekar|website/i, "Client Websites"],
  [/google report|relevance|blog|seo\b|redirect/i, "SEO & Reports"],
  [/practic|\brnd\b|learn|youtube|tutorial/i, "Learning & R&D"],
  [/dynamism/i, "Dynamism"],
  [/meeting|call with|weekly call|standup|stand-up|discussion/i, "Meetings"],
];
function project(text) {
  const t = /\b([A-Za-z]{2,5})\s*-\s*\d{2,5}/.exec(text);
  if (t && PREFIXES.has(t[1].toUpperCase())) return t[1].toUpperCase();
  for (const [re, name] of NAMED) if (re.test(text)) return name;
  return "General";
}

// ---------- parse ----------
const rows = parseCsv(readFileSync(file, "utf8"));
const days = []; // { date, line, flag, entries: [{text, minutes|null, line}] }
let cur = null, prevDate = null;

function startDay(a, b, yRaw, line, rest) {
  const r = resolveDate(Number(a), Number(b), yRaw, prevDate);
  if (!r) { cur = { date: null, line, flag: "unparseable-date", entries: [] }; days.push(cur); return; }
  cur = { date: r.iso, line, flag: r.flag, entries: [] };
  if (r.flag) cur.date = prevDate ?? r.iso;
  prevDate = cur.date;
  days.push(cur);
  if (rest) addEntry(rest, line);
}
function addEntry(text, line) {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t || /^total\b/i.test(t) || /^[*\-_=\s]+$/.test(t) || /^https?:\/\//i.test(t)) return;
  cur?.entries.push({ text: t, minutes: duration(t), line });
}

for (const { cells, line } of rows.slice(1)) {
  const text = cells[1] ?? "";
  if (!text.trim()) continue;
  const isSeq = /^\s*\d+\s*$/.test(cells[0] ?? "");
  const head = /^\s*(?:Daily Log|Date)\s*[-–:]?\s*/i.exec(text) ?? (isSeq ? /^\s*(?:[A-Za-z]{2,6}\s*)?[-–:]?\s*(?=\d{1,2}\s*[/\-.]\s*\d{1,2}\s*[/\-.]\s*\d{4})/.exec(text) : null);
  if (head) {
    const m = DATE_RE.exec(text.slice(head[0].length, head[0].length + 14));
    if (m) {
      const rest = text.slice(head[0].length + m.index + m[0].length).replace(/^[\s:.-]+/, "");
      startDay(m[1], m[2], m[3], line, /^Daily Log/i.test(head[0]) ? "" : rest);
      if (/^Daily Log/i.test(head[0])) for (const l of text.split("\n").slice(1)) addEntry(l, line);
      continue;
    }
  }
  if (cur) for (const l of text.split("\n")) addEntry(l, line);
}

// ---------- minutes + estimation ----------
const out = [];
const review = [];
for (const d of days) {
  if (!d.date) { review.push([d.line, "unparseable-date", "", ""]); continue; }
  if (d.flag) review.push([d.line, d.flag, d.date, `${d.entries.length} entries`]);
  for (const e of d.entries) if (project(e.text) === "Leave") e.minutes = 0;
  const timed = d.entries.filter((e) => e.minutes != null);
  const untimed = d.entries.filter((e) => e.minutes == null);
  const explicit = timed.reduce((a, e) => a + e.minutes, 0);
  const share = untimed.length ? Math.max(15, Math.round(Math.max(0, WORKDAY - explicit) / untimed.length / 5) * 5) : 0;
  for (const e of d.entries) {
    out.push({
      log_date: d.date,
      project: project(e.text),
      task: e.text.slice(0, 500),
      minutes: Math.min(1440, e.minutes ?? share),
      estimated: e.minutes == null,
    });
  }
}

// ---------- report ----------
const byProject = new Map();
for (const e of out) byProject.set(e.project, (byProject.get(e.project) ?? 0) + e.minutes);
const dates = out.map((e) => e.log_date).sort();
console.log(`Days: ${days.length}  Entries: ${out.length}  Range: ${dates[0]} -> ${dates.at(-1)}`);
console.log(`Timed: ${out.filter((e) => !e.estimated).length}  Estimated: ${out.filter((e) => e.estimated).length}`);
console.log(`Total hours: ${(out.reduce((a, e) => a + e.minutes, 0) / 60).toFixed(0)}`);
console.log("Projects (hours):");
for (const [p, m] of [...byProject].sort((a, b) => b[1] - a[1])) console.log(`  ${p.padEnd(28)} ${(m / 60).toFixed(0)}`);
console.log(`Dates needing review: ${review.length}`);
const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
writeFileSync("scripts/data/review.csv", ["sheet_line,issue,date_used,note", ...review.map((r) => r.map(q).join(","))].join("\n"));
writeFileSync("scripts/data/parsed.json", JSON.stringify(out, null, 1));

if (!commit) { console.log("\nDry run. Re-run with --commit to write to Supabase."); process.exit(0); }

// ---------- write ----------
for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(l);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PALETTE = ["#7c9cff", "#5eead4", "#f9a8d4", "#fcd34d", "#a78bfa", "#fb923c", "#86efac", "#67e8f9"];

const del = await sb.from("time_entries").delete().eq("source", "import");
if (del.error) throw new Error(del.error.message);

const ids = new Map();
let i = 0;
for (const name of byProject.keys()) {
  const r = await sb.from("projects").upsert({ name, color: PALETTE[i++ % PALETTE.length] }, { onConflict: "name" }).select("id,name").single();
  if (r.error) throw new Error(r.error.message);
  ids.set(name, r.data.id);
}
const payload = out.map((e) => ({ log_date: e.log_date, project_id: ids.get(e.project), task: e.task, minutes: e.minutes, estimated: e.estimated, source: "import" }));
for (let n = 0; n < payload.length; n += 500) {
  const r = await sb.from("time_entries").insert(payload.slice(n, n + 500));
  if (r.error) throw new Error(r.error.message);
}
console.log(`Inserted ${payload.length} entries.`);
