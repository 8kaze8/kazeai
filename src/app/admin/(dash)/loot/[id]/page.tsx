import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminLinker } from "@/features/admin/server/base";
import { getLootItem, questKeys } from "@/features/admin/server/queries";
import { LootEditor } from "@/features/admin/ui/editors/loot";
import { EntityEditHeader } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit loot item" };

export default async function LootItemPage({
  params,
}: PageProps<"/admin/loot/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const [item, quests] = await Promise.all([
    getLootItem(supabase, id),
    questKeys(supabase),
  ]);
  if (!item) notFound();
  const to = await adminLinker();
  return (
    <>
      <EntityEditHeader
        entity="loot"
        title={item.translations.en?.name ?? item.base.key}
        entityKey={item.base.key}
        back={to("/loot")}
      />
      <LootEditor
        id={item.id}
        base={item.base}
        translations={item.translations}
        quests={quests}
      />
    </>
  );
}
