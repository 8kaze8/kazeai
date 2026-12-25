/**
 * Content-Security-Policy values (imported by next.config.ts, which sets
 * them next to the other security headers: relative imports only, no
 * server-only code).
 *
 * The CSP is STATIC (no nonces) on purpose: every public page is
 * prerendered (○/◐) and served from the CDN, and a nonce needs a fresh
 * render per request. Next's App Router writes its RSC payload as inline
 * `<script>self.__next_f.push(…)</script>` tags whose content differs per
 * page and per build, so neither nonces nor hashes fit static pages:
 * `script-src` therefore keeps `'unsafe-inline'`. XSS is prevented
 * structurally instead (no innerHTML with content anywhere, sanitized
 * markdown, zod-checked URLs); the CSP still blocks every foreign script
 * origin, plugins, framing, form posts elsewhere and `<base>` hijacking.
 * The admin's pages are partially prerendered too, so it gets the same
 * kind of policy, widened for Supabase auth and Storage uploads.
 */

export interface CspOptions {
  /** `NEXT_PUBLIC_SUPABASE_URL` (its origin serves Storage and auth). */
  supabaseUrl?: string;
  /** `next dev`: React needs eval for its dev overlay and stacks. */
  dev?: boolean;
  /** A Vercel preview: allow the Vercel toolbar (comments, feedback). */
  preview?: boolean;
  /** PostHog has a project key: allow its EU ingestion host (public site). */
  posthog?: boolean;
}

/** Where PostHog events go. Its code is bundled, so no script host. */
export const POSTHOG_HOST = "https://eu.i.posthog.com";

type Policy = Record<string, string[]>;

/** The origin of a URL, or null when it is missing or malformed. */
export function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function serialize(policy: Policy): string {
  return Object.entries(policy)
    .map(([directive, sources]) =>
      sources.length ? `${directive} ${sources.join(" ")}` : directive,
    )
    .join("; ");
}

/** The Vercel toolbar on preview deployments (vercel.com/docs, CSP). */
function withPreviewToolbar(p: Policy): Policy {
  const add = (d: string, ...s: string[]) => {
    p[d] = [...(p[d] ?? ["'self'"]), ...s];
  };
  add("script-src", "https://vercel.live");
  add("connect-src", "https://vercel.live", "wss://ws-us3.pusher.com");
  add("img-src", "https://vercel.live", "https://vercel.com");
  add("frame-src", "https://vercel.live");
  add("font-src", "https://vercel.live", "https://assets.vercel.com");
  add("style-src", "https://vercel.live");
  return p;
}

function base(o: CspOptions): Policy {
  const supabase = originOf(o.supabaseUrl);
  const script = ["'self'", "'unsafe-inline'"];
  if (o.dev) script.push("'unsafe-eval'");
  return {
    "default-src": ["'self'"],
    "script-src": script,
    // React writes `style` attributes during SSR (CSS variables, sizes).
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...(supabase ? [supabase] : [])],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...(supabase ? [supabase] : [])],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
}

/** The public site. */
export function publicCsp(o: CspOptions = {}): string {
  const p = base(o);
  // Vercel Web Analytics and Speed Insights: same-origin scripts
  // (/_vercel/…) reporting to same-origin endpoints; the legacy vitals
  // host is kept for Speed Insights' fallback.
  p["connect-src"]?.push("https://vitals.vercel-insights.com");
  if (o.posthog) p["connect-src"]?.push(POSTHOG_HOST);
  return serialize(o.preview ? withPreviewToolbar(p) : p);
}

/**
 * The admin: sign-in runs in server actions; the browser talks to
 * Supabase only to PUT files to signed Storage upload URLs and to show
 * Storage images, both covered by the Supabase origin in `base`. No
 * analytics here.
 */
export function adminCsp(o: CspOptions = {}): string {
  const p = base(o);
  return serialize(o.preview ? withPreviewToolbar(p) : p);
}
