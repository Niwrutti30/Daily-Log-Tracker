"use client";

export default function PrintButton() {
  return (
    <button type="button" className="chip noprint" onClick={() => window.print()}>
      Print / Save PDF
    </button>
  );
}
