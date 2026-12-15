"use client";

import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("themechange", cb);
  return () => window.removeEventListener("themechange", cb);
};
const current = () => document.documentElement.dataset.theme === "light";

export default function ThemeToggle() {
  const light = useSyncExternalStore(subscribe, current, () => false);
  function toggle() {
    const next = light ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
    window.dispatchEvent(new Event("themechange"));
  }
  return (
    <button type="button" className="chip noprint" onClick={toggle} aria-label="Toggle light or dark theme" suppressHydrationWarning>
      {light ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}
