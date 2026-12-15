import Link from "next/link";

export default function PeriodBar({
  month,
  basePath,
  exportHref,
}: {
  month: string;
  basePath: string;
  exportHref: string;
}) {
  return (
    <div className="period noprint">
      <form method="get" action={basePath}>
        <input type="month" name="month" defaultValue={month === "all" ? "" : month} aria-label="Month" />
        <button>Go</button>
      </form>
      <Link href={`${basePath}?month=all`} className={month === "all" ? "chip active" : "chip"}>All time</Link>
      <a href={exportHref} className="chip">Export CSV</a>
    </div>
  );
}
