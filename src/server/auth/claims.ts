/**
 * The single admin rule: the server-controlled `app_metadata.role`.
 * (`user_metadata` is user-editable and must never be trusted for this.)
 * Mirrors the DB's `is_admin()` used by RLS.
 */
export function isAdminMetadata(appMetadata: unknown): boolean {
  return (
    typeof appMetadata === "object" &&
    appMetadata !== null &&
    (appMetadata as { role?: unknown }).role === "admin"
  );
}

export function isAdminClaims(
  claims: { app_metadata?: unknown } | null | undefined,
): boolean {
  return isAdminMetadata(claims?.app_metadata);
}
