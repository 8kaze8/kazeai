"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { adminHref } from "@/server/auth/admin";
import { isAdminMetadata } from "@/server/auth/claims";

const credentials = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type LoginState = { error: string | null; email: string };

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = credentials.safeParse({
    email,
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid email and password.", email };
  }

  const supabase = await createAdminClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (!error && isAdminMetadata(data.user.app_metadata)) {
    redirect(await adminHref("/admin"));
  }
  // A valid non-admin account must not keep a session.
  if (!error) await supabase.auth.signOut();
  // Same message for every failure: no account enumeration.
  return { error: "Invalid credentials.", email };
}

export async function logout(): Promise<void> {
  const supabase = await createAdminClient();
  await supabase.auth.signOut();
  redirect(await adminHref("/admin/login"));
}
