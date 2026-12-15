import type { Metadata } from "next";
import { listEntity } from "@/features/admin/server/queries";
import { NewQuest } from "@/features/admin/ui/editors/quests";
import { EntityListPage } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Quests" };

export default async function QuestsPage() {
  const { supabase } = await requireAdmin();
  const rows = await listEntity(supabase, "quests");
  return (
    <EntityListPage
      entity="quests"
      rows={rows}
      description="The Dungeon's rooms and their quest windows, in Dungeon order."
      create={<NewQuest />}
    />
  );
}
