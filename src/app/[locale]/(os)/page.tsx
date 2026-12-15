import { getTranslations } from "next-intl/server";

/** Temporary P1 placeholder — replaced by the desktop shell in P4. */
export default async function DesktopPage() {
  const t = await getTranslations("boot");
  return (
    <main>
      <h1>{t("motto")}</h1>
      <p>{t("booting")}</p>
    </main>
  );
}
