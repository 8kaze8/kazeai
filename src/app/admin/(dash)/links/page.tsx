import type { Metadata } from "next";
import { listEntity } from "@/features/admin/server/queries";
import { NewLink } from "@/features/admin/ui/editors/simple";
import { EntityListPage } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Links" };

export default async function LinksPage() {
  const { supabase } = await requireAdmin();
  const rows = await listEntity(supabase, "links");
  return (
    <EntityListPage
      entity="links"
      rows={rows}
      description="The contact details on Contact, CV and the terminal."
      create={<NewLink />}
    />
  );
}
