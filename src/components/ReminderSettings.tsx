"use client";

import { useEffect, useState } from "react";
import { removeSubscription, saveSubscription, sendTestPush } from "@/app/actions";

function b64ToUint8(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export default function ReminderSettings({ publicKey: rawKey }: { publicKey: string }) {
  // Tolerate stray whitespace or quotes pasted into the env var.
  const publicKey = rawKey.replace(/[\s"']/g, "");
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on" | "blocked">("loading");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !publicKey) return setState("unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, [publicKey]);

  async function enable() {
    setBusy(true);
    setMsg("");
    try {
      if (!/^[A-Za-z0-9_-]{80,100}$/.test(publicKey)) {
        setMsg(`The push key set on the server looks wrong (${publicKey.length} characters, expected 87). Re-paste NEXT_PUBLIC_VAPID_PUBLIC_KEY in Vercel and redeploy.`);
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(publicKey) });
      const r = await saveSubscription(sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } });
      setMsg(r.message);
      if (r.ok) setState("on");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not enable reminders.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await removeSubscription(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
    setMsg("Reminders turned off on this device.");
    setBusy(false);
  }

  async function test() {
    setBusy(true);
    setMsg((await sendTestPush()).message);
    setBusy(false);
  }

  return (
    <div className="glass reminders noprint">
      <div>
        <strong>🔔 Daily reminders</strong>
        <p className="muted">4:00 PM — pending tasks · 10:00 PM — fill your daily log. Delivered even when this tab is closed.</p>
      </div>
      <div className="row" style={{ marginTop: 0 }}>
        {state === "unsupported" && <span className="muted">This browser doesn&apos;t support push notifications.</span>}
        {state === "blocked" && <span className="error">Notifications are blocked — allow them in your browser&apos;s site settings.</span>}
        {state === "off" && <button className="primary" onClick={enable} disabled={busy}>Enable on this device</button>}
        {state === "on" && (
          <>
            <span className="ok">● On for this device</span>
            <button className="chip" onClick={test} disabled={busy}>Send test</button>
            <button className="chip" onClick={disable} disabled={busy}>Turn off</button>
          </>
        )}
        {msg && <span className="muted" role="status">{msg}</span>}
      </div>
    </div>
  );
}
