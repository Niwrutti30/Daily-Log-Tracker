"use client";

import { useState } from "react";

export default function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: user can still select the text manually */
    }
  }

  return (
    <div className="row" style={{ marginTop: 0 }}>
      <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Manager share link" />
      <button type="button" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
    </div>
  );
}
