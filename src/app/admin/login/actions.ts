"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { adminHref } from "@/server/auth/admin";
import { isAdminAccountClaims, isAdminMetadata } from "@/server/auth/claims";
import {
  enroll,
  failed,
  nextStep,
  totpFactors,
  type LoginState,
} from "@/server/auth/mfa";

const credentials = z.object({
  email: z.email(),
  password: z.string().min(1),
});
const totpCode = z.string().regex(/^\d{6}$/);

async function password(formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = credentials.safeParse({
    email,
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      step: "password",
      error: "Enter a valid email and password.",
      email,
    };
  }
  const supabase = await createAdminClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return failed(email);
  if (!isAdminMetadata(data.user.app_metadata)) {
    // A valid non-admin account must not keep a session.
    await supabase.auth.signOut();
    return failed(email);
  }
  const next = await nextStep(supabase, email);
  return next.step === "enroll" ? enroll(supabase, email) : next;
}

/** The second step (and the end of a setup): a code from the app. */
async function code(prev: LoginState, formData: FormData): Promise<LoginState> {
  const supabase = await createAdminClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!isAdminAccountClaims(claims?.claims)) {
    return { step: "password", error: "Sign in again.", email: prev.email };
  }
  const parsed = totpCode.safeParse(
    String(formData.get("code") ?? "").replace(/\s/g, ""),
  );
  if (!parsed.success) return { ...prev, error: "Enter the 6-digit code." };
  const factors = await totpFactors(supabase);
  const factor = factors?.verified ?? factors?.pending.at(-1);
  if (!factor) return { ...prev, step: "enroll", error: "Set it up again." };
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: parsed.data,
  });
  if (error) return { ...prev, error: "Invalid code." };
  redirect(await adminHref("/admin"));
}

/** Shows (again) the QR code for an account with no authenticator. */
async function setup(prev: LoginState): Promise<LoginState> {
  const supabase = await createAdminClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!isAdminAccountClaims(claims?.claims)) {
    return { step: "password", error: "Sign in again.", email: prev.email };
  }
  return enroll(supabase, prev.email);
}

/** The login form's one action; the submit button names the step. */
export async function login(
  prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  switch (formData.get("intent")) {
    case "code":
      return code(prev, formData);
    case "enroll":
      return setup(prev);
    default:
      return password(formData);
  }
}

export async function logout(): Promise<void> {
  const supabase = await createAdminClient();
  await supabase.auth.signOut();
  redirect(await adminHref("/admin/login"));
}
