import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";
import { siteVerification } from "@/lib/seo/verification";
import { getQuests } from "@/server/data";
import { ConsentProvider } from "@/features/analytics/ui/ConsentProvider";
import { fontVariables } from "@/features/os/ui/fonts";
import { VercelInsights } from "@/features/os/ui/VercelInsights";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a1717",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: { default: t("title"), template: `%s · ${t("siteName")}` },
    description: t("description"),
    verification: siteVerification(env),
  };
}

export default async function LocaleLayout({
  children,
}: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  // `[locale]` matches any first segment; only real locales may render.
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "consent" });
  const key = env.NEXT_PUBLIC_POSTHOG_KEY;
  const analytics = key
    ? { apiKey: key, test: env.NEXT_PUBLIC_POSTHOG_TEST === "1" }
    : null;
  const projects = analytics
    ? Object.fromEntries((await getQuests(locale)).map((q) => [q.slug, q.key]))
    : {};
  return (
    <html lang={locale} className={fontVariables}>
      {/* No NextIntlClientProvider: client components get their strings as
          props from the server (architecture §7), and locale-aware links
          come from @/i18n/link. */}
      <body>
        <ConsentProvider
          config={analytics}
          copy={{
            title: t("title"),
            body: t("body"),
            more: t("more"),
            accept: t("accept"),
            reject: t("reject"),
            prefs: t("prefs"),
            privacy: t("privacy"),
            accepted: t("accepted"),
            rejected: t("rejected"),
          }}
          projects={projects}
        >
          {children}
        </ConsentProvider>
        {/* Only on Vercel, where /_vercel/insights and speed-insights exist. */}
        {process.env.VERCEL ? <VercelInsights /> : null}
      </body>
    </html>
  );
}
