# Analytics and consent

PostHog (EU, `https://eu.i.posthog.com`) runs only after an explicit Accept.
Vercel Web Analytics and Speed Insights are cookieless and always on; the
banner and `/privacy` say so.

| Env var                      | Meaning                                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_POSTHOG_KEY`    | Public project key (`phc_…`). Unset: no banner, no PostHog. Any other shape fails the build.          |
| `NEXT_PUBLIC_POSTHOG_TEST=1` | Banner and events on any host, not only kazeai.dev, automated browsers included. Never in production. |

Both are read at build time: changing one needs a new deployment.

## Where things are (`src/features/analytics`)

- `model/catalog.ts`: the six custom events. Nothing else can be sent.
- `model/properties.ts`: the property names that may leave the browser.
- `model/consent.ts`: the stored answer (`kazeos.consent`: version, choice, time).
- `model/client.ts`: the only import of posthog-js, dynamic, after a yes.
- `model/signals.ts`: bus signals and link clicks → events.
- `ui/ConsentProvider.tsx`: banner, page views, "Cookie preferences" link.

## Rules

- Changing the banner text, an event, a property or the privacy page's
  meaning: raise `CONSENT_VERSION`. Everyone is asked again.
- No personal data, no typed text. `/admin` is outside the provider.
- No ad-blocker proxy, no wildcard in the CSP.

## Testing

`e2e/consent.spec.ts` needs its own build; a normal build runs only its
"without a key" test:

```bash
NEXT_PUBLIC_POSTHOG_KEY=phc_e2eFakeKey NEXT_PUBLIC_POSTHOG_TEST=1 npm run build
npx playwright test e2e/consent.spec.ts
```
