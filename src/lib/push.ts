import * as webpush from "web-push";
import { db } from "./supabase";

// SERVER ONLY.
let configured = false;
export function pushConfigured() {
  return !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

// Env vars pasted into dashboards often carry stray spaces, line breaks or quotes.
const clean = (v: string | undefined) => (v ?? "").replace(/^[\s"']+|[\s"']+$/g, "");

function setup() {
  if (configured) return;
  webpush.setVapidDetails(
    clean(process.env.VAPID_SUBJECT) || "mailto:admin@example.com",
    clean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY).replace(/\s/g, ""),
    clean(process.env.VAPID_PRIVATE_KEY).replace(/\s/g, ""),
  );
  configured = true;
}

/** Sends to every saved browser; prunes subscriptions the push service says are gone. */
export async function sendToAll(payload: { title: string; body: string; url: string; tag?: string }) {
  if (!pushConfigured()) return { sent: 0, removed: 0, failed: 0, error: "Push keys are not configured." };
  try {
    setup();
  } catch (e) {
    return { sent: 0, removed: 0, failed: 0, error: `Push keys are invalid: ${e instanceof Error ? e.message : String(e)}` };
  }
  const { data } = await db().from("push_subscriptions").select("endpoint,p256dh,auth");
  let sent = 0;
  let removed = 0;
  let failed = 0;
  for (const s of data ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 6 });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) {
        await db().from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        removed++;
      } else failed++;
    }
  }
  return { sent, removed, failed };
}
