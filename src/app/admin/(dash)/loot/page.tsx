import type { Metadata } from "next";
import { listEntity, questKeys } from "@/features/admin/server/queries";
import { NewLootItem } from "@/features/admin/ui/editors/loot";
import { EntityListPage } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Loot" };

export default async function LootPage() {
  const { supabase } = await requireAdmin();
  const [rows, quests] = await Promise.all([
    listEntity(supabase, "loot"),
    questKeys(supabase),
  ]);
  return (
    <EntityListPage
      entity="loot"
      rows={rows}
      description="Results (from quests and the door) and curios (from events). Keys live in visitors' saved progress: never reuse one."
      create={<NewLootItem quests={quests} />}
    />
  );
}
