import { safeEqual } from "@/lib/auth";
import { countOpenPending, getDayTotals } from "@/lib/data";
import { sendToAll } from "@/lib/push";
import { fmtMinutes, todayISO } from "@/lib/time";

const respond = (r: { error?: string }) => Response.json(r, { status: r.error ? 500 : 200 });

// Called by Vercel Cron (see vercel.json) with "Authorization: Bearer $CRON_SECRET".
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });

  const kind = new URL(request.url).searchParams.get("kind");

  if (kind === "pending") {
    const c = await countOpenPending();
    if (c.open === 0) return Response.json({ skipped: "no open tasks" });
    const body = `${c.open} task${c.open === 1 ? "" : "s"} still pending` + (c.overdue ? ` · ${c.overdue} overdue` : "") + (c.dueToday ? ` · ${c.dueToday} due today` : "");
    return respond(await sendToAll({ title: "Pending tasks", body, url: "/?tab=pending", tag: "pending" }));
  }

  if (kind === "log") {
    const today = todayISO();
    const mins = (await getDayTotals(today, today)).get(today) ?? 0;
    const body = mins === 0 ? "You haven't logged anything today. Fill in your daily log." : `You've logged ${fmtMinutes(mins)} today. Anything to add before the day ends?`;
    return respond(await sendToAll({ title: "Fill your daily log", body, url: "/", tag: "daily-log" }));
  }

  return new Response("kind must be pending or log", { status: 400 });
}
