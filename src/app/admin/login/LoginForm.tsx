"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initial: LoginState = { error: null, email: "" };
const field =
  "rounded border border-neutral-700 bg-neutral-900 px-3 py-2 aria-invalid:border-red-500";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);
  const invalid = state.error !== null;
  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          aria-invalid={invalid}
          aria-describedby={invalid ? "login-error" : undefined}
          className={field}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={invalid}
          aria-describedby={invalid ? "login-error" : undefined}
          className={field}
        />
      </label>
      {invalid ? (
        <p id="login-error" role="alert" className="text-sm text-red-400">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-cyan-400 px-3 py-2 font-medium text-neutral-950 disabled:opacity-50"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
