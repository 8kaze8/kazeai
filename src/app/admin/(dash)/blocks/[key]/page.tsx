import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isBlockKey } from "@/content/blocks";
import { adminLinker } from "@/features/admin/server/base";
import { getBlock } from "@/features/admin/server/queries";
import { BlockEditor } from "@/features/admin/ui/editors/blocks";
import { BackLink } from "@/features/admin/ui/pages";
import { PageHeader } from "@/features/admin/ui/primitives";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Edit block" };

export default async function BlockPage({
  params,
}: PageProps<"/admin/blocks/[key]">) {
  const { supabase } = await requireAdmin();
  const key = decodeURIComponent((await params).key);
  if (!isBlockKey(key)) notFound();
  const [data, to] = await Promise.all([
    getBlock(supabase, key),
    adminLinker(),
  ]);
  return (
    <>
      <PageHeader
        back={<BackLink href={to("/blocks")}>Content blocks</BackLink>}
        title={<span className="font-mono">{key}</span>}
        description="English is required; another language without its own version shows the English copy."
      />
      <BlockEditor blockKey={key} data={data} />
    </>
  );
}
