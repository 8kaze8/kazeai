import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminLinker } from "@/features/admin/server/base";
import { getPost, listBucket } from "@/features/admin/server/queries";
import { PostEditor } from "@/features/admin/ui/editors/posts";
import { EntityEditHeader } from "@/features/admin/ui/pages";
import { env } from "@/lib/env";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit post" };

export default async function PostPage({
  params,
}: PageProps<"/admin/posts/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const [post, media] = await Promise.all([
    getPost(supabase, id),
    listBucket(supabase, "media"),
  ]);
  if (!post) notFound();
  const to = await adminLinker();
  return (
    <>
      <EntityEditHeader
        entity="posts"
        title={post.translations.en?.title ?? post.base.key}
        entityKey={post.base.key}
        back={to("/posts")}
      />
      <PostEditor
        id={post.id}
        base={post.base}
        translations={post.translations}
        media={media.map((m) => m.path)}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
      />
    </>
  );
}
