-- links.url: a site path may not start with `/\` either — browsers read
-- `/\host` as the protocol-relative `//host` (off-site). Mirrors SAFE_URL in
-- src/content/common.ts.
alter table public.links drop constraint links_url_check;
alter table public.links add constraint links_url_check
  check (url ~ '^(https://[^[:space:]]+|mailto:[^[:space:]]+|/([^/\\[:space:]][^[:space:]]*)?)$');
