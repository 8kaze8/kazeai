import type { Metadata } from "next";
import { listBucket, listEntity } from "@/features/admin/server/queries";
import { NewPost } from "@/features/admin/ui/editors/posts";
import { EntityListPage } from "@/features/admin/ui/pages";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage() {
  const { supabase } = await requireAdmin();
  const [rows, media] = await Promise.all([
    listEntity(supabase, "posts"),
    listBucket(supabase, "media"),
  ]);
  return (
    <EntityListPage
      entity="posts"
      rows={rows}
      description="The Research Lab. Each language is published on its own, so a post can go out in English first."
      create={<NewPost media={media.map((m) => m.path)} />}
      orderNote="The Lab shows articles newest first by date; this order only sorts the samples."
    />
  );
}
