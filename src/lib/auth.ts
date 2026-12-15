import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "tt_admin";

function sha(v: string) {
  return createHash("sha256").update(v).digest();
}

export function safeEqual(a: string, b: string) {
  return timingSafeEqual(sha(a), sha(b));
}

function sessionValue() {
  const pin = process.env.ADMIN_PIN;
  const secret = process.env.SESSION_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!pin || !secret) throw new Error("Missing ADMIN_PIN or session secret");
  // Changing the PIN or secret invalidates every existing session.
  return createHmac("sha256", secret).update(`admin:${pin}`).digest("hex");
}

export function pinMatches(input: string) {
  const pin = process.env.ADMIN_PIN;
  return !!pin && safeEqual(input, pin);
}

export function tokenMatches(token: string | null | undefined) {
  const expected = process.env.MANAGER_SHARE_TOKEN;
  return !!expected && !!token && safeEqual(token, expected);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  return !!value && safeEqual(value, sessionValue());
}

export async function startAdminSession() {
  (await cookies()).set(COOKIE, sessionValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}
