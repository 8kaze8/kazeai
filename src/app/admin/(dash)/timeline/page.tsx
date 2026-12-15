import type { Metadata } from "next";
import { listEntity } from "@/features/admin/server/queries";
import { NewTimelineEntry } from "@/features/admin/ui/editors/simple";
import { EntityListPage } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Timeline" };

export default async function TimelinePage() {
  const { supabase } = await requireAdmin();
  const rows = await listEntity(supabase, "timeline");
  return (
    <EntityListPage
      entity="timeline"
      rows={rows}
      description="Timeline archives and the CV's experience list: roles, talks and workshops."
      create={<NewTimelineEntry />}
    />
  );
}
