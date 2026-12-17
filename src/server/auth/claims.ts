/**
 * The single admin rule: the server-controlled `app_metadata.role`
 * (`user_metadata` is user-editable and must never be trusted for this),
 * AND a session that passed the second factor (`aal2`: password + TOTP).
 * Mirrors the DB's `is_admin()` used by RLS.
 */
export function isAdminMetadata(appMetadata: unknown): boolean {
  return (
    typeof appMetadata === "object" &&
    appMetadata !== null &&
    (appMetadata as { role?: unknown }).role === "admin"
  );
}

type Claims = { app_metadata?: unknown; aal?: unknown } | null | undefined;

/** An admin account, signed in with the password only so far (aal1). */
export function isAdminAccountClaims(claims: Claims): boolean {
  return isAdminMetadata(claims?.app_metadata);
}

/** An admin session: the admin account, past its second factor. */
export function isAdminClaims(claims: Claims): boolean {
  return isAdminAccountClaims(claims) && claims?.aal === "aal2";
}
