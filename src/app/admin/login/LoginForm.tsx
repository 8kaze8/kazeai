"use client";

import { useActionState } from "react";
import { inputClass } from "@/features/admin/ui/form/fields";
import { buttonClass } from "@/features/admin/ui/primitives";
import type { LoginState } from "@/server/auth/mfa";
import { login, logout } from "./actions";

const label = "flex flex-col gap-1 text-xs font-medium text-ink";

function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p id="login-error" role="alert" className="text-sm text-danger">
      {error}
    </p>
  ) : null;
}

/** The 6-digit field of the second step and of the setup. */
function CodeField({ invalid }: { invalid: boolean }) {
  return (
    <label className={label}>
      Authenticator code
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        required
        autoFocus
        aria-invalid={invalid}
        aria-describedby={invalid ? "login-error" : undefined}
        className={inputClass}
      />
    </label>
  );
}

export function LoginForm({ initial }: { initial: LoginState }) {
  const [state, action, pending] = useActionState(login, initial);
  const invalid = state.error !== null;

  if (state.step === "password") {
    return (
      <form action={action} className="flex w-full flex-col gap-3">
        <label className={label}>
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
        <label className={label}>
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
        <ErrorLine error={state.error} />
        <button
          type="submit"
          name="intent"
          value="password"
          disabled={pending}
          className={buttonClass("primary")}
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    );
  }

  const settingUp = state.step === "enroll";
  return (
    <div className="flex w-full flex-col gap-3">
      {settingUp ? (
        <div className="flex flex-col gap-2 text-xs text-muted">
          <p>
            Two-step sign-in is required. Scan this code with an authenticator
            app (1Password, Google Authenticator, Authy…), then enter the
            6-digit code it shows.
          </p>
          {state.qr ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- an SVG data URL from Supabase */}
              <img
                src={state.qr}
                alt="Authenticator QR code"
                width={176}
                height={176}
                className="self-center rounded bg-white p-2"
              />
              <p>
                Or enter this key by hand:{" "}
                <code className="break-all text-ink select-all">
                  {state.secret}
                </code>
              </p>
            </>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-muted">
          Enter the code from your authenticator app.
        </p>
      )}
      {settingUp && !state.qr ? (
        <form action={action}>
          <ErrorLine error={state.error} />
          <button
            type="submit"
            name="intent"
            value="enroll"
            disabled={pending}
            className={buttonClass("primary")}
          >
            Set up the authenticator
          </button>
        </form>
      ) : (
        <form action={action} className="flex flex-col gap-3">
          <CodeField invalid={invalid} />
          <ErrorLine error={state.error} />
          <button
            type="submit"
            name="intent"
            value="code"
            disabled={pending}
            className={buttonClass("primary")}
          >
            {pending ? "Checking…" : "Verify"}
          </button>
        </form>
      )}
      <form action={logout}>
        <button type="submit" className="text-xs text-muted underline">
          Use another account
        </button>
      </form>
    </div>
  );
}
