import "server-only";
import type { createAdminClient } from "@/lib/supabase/server";

/**
 * Admin sign-in has two steps: the password (aal1), then a TOTP code from
 * an authenticator app (aal2). Only an aal2 session is an admin
 * (claims.ts, the DB's is_admin()). An admin account with no
 * authenticator yet is shown a QR code to set one up first; once a factor
 * is verified, adding another needs aal2 (Supabase), so a stolen password
 * cannot swap it out.
 */
export type LoginStep = "password" | "code" | "enroll";
export type LoginState = {
  step: LoginStep;
  error: string | null;
  email: string;
  /** enroll: the authenticator QR (an SVG data URL) and its secret. */
  qr?: string;
  secret?: string;
};

type Client = Awaited<ReturnType<typeof createAdminClient>>;

/** Same message for every failure: no account enumeration. */
export const failed = (email: string): LoginState => ({
  step: "password",
  error: "Invalid credentials.",
  email,
});

/** The verified TOTP factor, and any setup that was never finished. */
export async function totpFactors(supabase: Client) {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return null;
  return {
    verified: data.totp[0] ?? null,
    pending: data.all.filter(
      (f) => f.factor_type === "totp" && f.status === "unverified",
    ),
  };
}

/** The step a signed-in admin account (aal1) continues with. */
export async function nextStep(
  supabase: Client,
  email: string,
): Promise<LoginState> {
  const factors = await totpFactors(supabase);
  if (!factors) return failed(email);
  return factors.verified
    ? { step: "code", error: null, email }
    : { step: "enroll", error: null, email };
}

/** Starts (or restarts) setting up an authenticator for this account. */
export async function enroll(
  supabase: Client,
  email: string,
): Promise<LoginState> {
  const factors = await totpFactors(supabase);
  if (!factors) return failed(email);
  if (factors.verified) return { step: "code", error: null, email };
  // An unfinished setup: start over with a fresh secret.
  for (const f of factors.pending) {
    await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "KazeOS admin",
  });
  if (error) {
    return { step: "enroll", error: "Could not start the setup.", email };
  }
  return {
    step: "enroll",
    error: null,
    email,
    qr: data.totp.qr_code,
    secret: data.totp.secret,
  };
}
