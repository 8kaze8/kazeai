"use client";

import { useActionState } from "react";
import { inputClass } from "@/features/admin/ui/form/fields";
import { buttonClass } from "@/features/admin/ui/primitives";
import { login, type LoginState } from "./actions";

const initial: LoginState = { error: null, email: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);
  const invalid = state.error !== null;
  return (
    <form action={action} className="flex w-full flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs font-medium text-ink">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          aria-invalid={invalid}
          aria-describedby={invalid ? "login-error" : undefined}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-ink">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={invalid}
          aria-describedby={invalid ? "login-error" : undefined}
          className={inputClass}
        />
      </label>
      {invalid ? (
        <p id="login-error" role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={buttonClass("primary")}
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
