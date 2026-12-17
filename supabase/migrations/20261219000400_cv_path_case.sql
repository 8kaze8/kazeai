-- The CV's object path may use capitals ("Kadir_Zeyrek_Resume.pdf" is the
-- name a recruiter saves). Mirrors src/content/profile.ts.
alter table public.site_profile drop constraint site_profile_cv_path_check;
alter table public.site_profile add constraint site_profile_cv_path_check
  check (cv_path ~ '^[A-Za-z0-9][A-Za-z0-9._-]*(/[A-Za-z0-9][A-Za-z0-9._-]*)*\.pdf$');
