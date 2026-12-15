import { isAdmin, tokenMatches } from "@/lib/auth";
import { getEntries } from "@/lib/data";
import { currentMonth, monthRange } from "@/lib/time";

function csvCell(v: string | number) {
  let s = String(v);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!(await isAdmin()) && !tokenMatches(url.searchParams.get("token"))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const raw = url.searchParams.get("month") ?? "";
  const month = raw === "all" ? "all" : monthRange(raw) ? raw : currentMonth();
  const entries = await getEntries(month);

  const lines = ["Date,Project,Task,Minutes,Hours"];
  for (const e of [...entries].reverse()) {
    lines.push(
      [e.log_date, e.project.name, e.task, e.minutes, (e.minutes / 60).toFixed(2)].map(csvCell).join(","),
    );
  }
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="daily-log-${month}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
