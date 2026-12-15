"use client";

import { useActionState } from "react";
import { login, type FormState } from "@/app/actions";

const initial: FormState = { ok: false, message: "" };

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);
  return (
    <form action={action} className="glass login">
      <h2>Sign in</h2>
      <p className="muted">Enter your admin PIN to log time.</p>
      <input
        name="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        placeholder="PIN"
        required
        autoFocus
      />
      <button disabled={pending}>{pending ? "Checking…" : "Unlock"}</button>
      {state.message && <p className="error" role="alert">{state.message}</p>}
    </form>
  );
}
