import type { Metadata } from "next";
import { listEntity } from "@/features/admin/server/queries";
import { NewSkill } from "@/features/admin/ui/editors/simple";
import { EntityListPage } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Skills" };

export default async function SkillsPage() {
  const { supabase } = await requireAdmin();
  const rows = await listEntity(supabase, "skills");
  return (
    <EntityListPage
      entity="skills"
      rows={rows}
      description="The About window's inventory chips."
      create={<NewSkill />}
    />
  );
}
