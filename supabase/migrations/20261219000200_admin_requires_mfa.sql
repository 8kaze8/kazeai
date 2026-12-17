-- Admin writes need the second factor: the admin role AND an aal2 session
-- (password + TOTP). A stolen or guessed password alone (aal1) can sign in
-- but can no longer write anything. Mirrors src/server/auth/claims.ts.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      and (auth.jwt() ->> 'aal') = 'aal2',
    false
  );
$$;
