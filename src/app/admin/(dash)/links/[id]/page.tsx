import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminLinker } from "@/features/admin/server/base";
import { getLink } from "@/features/admin/server/queries";
import { LinkEditor } from "@/features/admin/ui/editors/simple";
import { EntityEditHeader } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit link" };

export default async function LinkPage({
  params,
}: PageProps<"/admin/links/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const link = await getLink(supabase, id);
  if (!link) notFound();
  const to = await adminLinker();
  return (
    <>
      <EntityEditHeader
        entity="links"
        title={link.translations.en?.label ?? link.base.key}
        entityKey={link.base.key}
        back={to("/links")}
      />
      <LinkEditor
        id={link.id}
        base={link.base}
        translations={link.translations}
      />
    </>
  );
}
