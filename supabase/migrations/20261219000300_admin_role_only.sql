-- Back to the one admin rule: the admin role (password sign-in). The
-- second factor (20261219000200) was dropped as too much for a portfolio.
-- Mirrors src/server/auth/claims.ts.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;
