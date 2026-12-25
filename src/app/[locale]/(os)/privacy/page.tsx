import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { Pane } from "@/features/windows/ui/Pane";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";

const SECTIONS = [
  "always",
  "posthog",
  "never",
  "why",
  "device",
  "undo",
] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "privacy" });
  return routeMeta(locale, {
    paths: samePathEverywhere("/privacy"),
    title: t("title"),
    description: t("description"),
  });
}

/** What the site measures. Say the same as features/analytics does, and
 *  raise CONSENT_VERSION when that changes. */
export default async function PrivacyPage({
  params,
}: PageProps<"/[locale]/privacy">) {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "privacy" });
  return (
    <Pane id="privacy">
      <SectionJsonLd locale={locale} path="/privacy" />
      <h1 tabIndex={-1}>{t("title")}</h1>
      <p className="lead">{t("lead")}</p>
      {SECTIONS.map((k) => (
        <section key={k}>
          <h2 className="h3">{t(`sections.${k}.heading`)}</h2>
          <p>{t(`sections.${k}.body`)}</p>
        </section>
      ))}
    </Pane>
  );
}
