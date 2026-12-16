import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminLinker } from "@/features/admin/server/base";
import { getSkill } from "@/features/admin/server/queries";
import { SkillEditor } from "@/features/admin/ui/editors/simple";
import { EntityEditHeader } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit skill" };

export default async function SkillPage({
  params,
}: PageProps<"/admin/skills/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const skill = await getSkill(supabase, id);
  if (!skill) notFound();
  const to = await adminLinker();
  return (
    <>
      <EntityEditHeader
        entity="skills"
        title={skill.translations.en?.name ?? skill.base.key}
        entityKey={skill.base.key}
        back={to("/skills")}
      />
      <SkillEditor
        id={skill.id}
        base={skill.base}
        translations={skill.translations}
      />
    </>
  );
}
