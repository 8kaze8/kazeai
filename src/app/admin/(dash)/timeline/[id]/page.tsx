import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminLinker } from "@/features/admin/server/base";
import { getTimelineEntry } from "@/features/admin/server/queries";
import { TimelineEditor } from "@/features/admin/ui/editors/simple";
import { EntityEditHeader } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit timeline entry" };

export default async function TimelineEntryPage({
  params,
}: PageProps<"/admin/timeline/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const entry = await getTimelineEntry(supabase, id);
  if (!entry) notFound();
  const to = await adminLinker();
  return (
    <>
      <EntityEditHeader
        entity="timeline"
        title={entry.translations.en?.title ?? entry.base.key}
        entityKey={entry.base.key}
        back={to("/timeline")}
      />
      <TimelineEditor
        id={entry.id}
        base={entry.base}
        translations={entry.translations}
      />
    </>
  );
}
