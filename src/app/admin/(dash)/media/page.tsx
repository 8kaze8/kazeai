import type { Metadata } from "next";
import { getProfile, listBucket } from "@/features/admin/server/queries";
import {
  CvUploader,
  MediaManager,
} from "@/features/admin/ui/media/MediaManager";
import { PageHeader } from "@/features/admin/ui/primitives";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Media & CV" };

export default async function MediaPage() {
  const { supabase } = await requireAdmin();
  const [media, documents, profile] = await Promise.all([
    listBucket(supabase, "media"),
    listBucket(supabase, "documents"),
    getProfile(supabase),
  ]);
  const cvPath = profile.base.cvPath;
  return (
    <>
      <PageHeader
        title="Media & CV"
        description="Images for posts and pages, and the CV PDF."
      />
      <div className="flex flex-col gap-4">
        <CvUploader
          cvPath={cvPath}
          current={documents.find((d) => d.path === cvPath) ?? null}
        />
        <MediaManager files={media} />
      </div>
    </>
  );
}
