import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { isISODate, todayISO } from "@/lib/time";
import WeeklySummary from "@/components/WeeklySummary";

export const metadata: Metadata = { title: "Daily Log — Weekly summary", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export default function SummaryPage(props: Props) {
  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Weekly summary</h1>
          <p className="subtitle">Printable report of your week</p>
        </div>
      </header>
      <Suspense fallback={<div className="glass">Loading…</div>}>
        <Body {...props} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: Props) {
  if (!(await isAdmin())) redirect("/");
  const sp = await searchParams;
  const w = typeof sp.week === "string" && isISODate(sp.week) ? sp.week : todayISO();
  return <WeeklySummary week={w} basePath="/summary" backHref="/" />;
}
