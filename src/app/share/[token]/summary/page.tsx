import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { tokenMatches } from "@/lib/auth";
import { isISODate, todayISO } from "@/lib/time";
import WeeklySummary from "@/components/WeeklySummary";

export const metadata: Metadata = { title: "Daily Log — Weekly summary", robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default function SharedSummary(props: Props) {
  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Weekly summary</h1>
          <p className="subtitle">Shared, read-only view</p>
        </div>
      </header>
      <Suspense fallback={<div className="glass">Loading…</div>}>
        <Body {...props} />
      </Suspense>
    </main>
  );
}

async function Body({ params, searchParams }: Props) {
  await connection();
  const { token } = await params;
  if (!tokenMatches(token)) notFound();
  const sp = await searchParams;
  const w = typeof sp.week === "string" && isISODate(sp.week) ? sp.week : todayISO();
  const base = `/share/${encodeURIComponent(token)}`;
  return <WeeklySummary week={w} basePath={`${base}/summary`} backHref={base} />;
}
