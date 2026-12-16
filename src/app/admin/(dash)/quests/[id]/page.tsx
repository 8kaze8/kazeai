import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminLinker } from "@/features/admin/server/base";
import { getQuest } from "@/features/admin/server/queries";
import { QuestEditor } from "@/features/admin/ui/editors/quests";
import { EntityEditHeader } from "@/features/admin/ui/pages";
import { env } from "@/lib/env";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit quest" };

export default async function QuestPage({
  params,
}: PageProps<"/admin/quests/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const quest = await getQuest(supabase, id);
  if (!quest) notFound();
  const to = await adminLinker();
  return (
    <>
      <EntityEditHeader
        entity="quests"
        title={quest.translations.en?.name ?? quest.base.key}
        entityKey={quest.base.key}
        back={to("/quests")}
      />
      <QuestEditor
        id={quest.id}
        base={quest.base}
        translations={quest.translations}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
      />
    </>
  );
}
