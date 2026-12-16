import type { Metadata } from "next";
import Link from "next/link";
import { LOCALES } from "@/features/admin/model/entities";
import { adminLinker } from "@/features/admin/server/base";
import { listBlocks } from "@/features/admin/server/queries";
import { Badge, PageHeader } from "@/features/admin/ui/primitives";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Content blocks" };

/** "terminal.help" → group "terminal". */
const groupOf = (key: string) => key.split(".")[0] ?? key;

export default async function BlocksPage() {
  const { supabase } = await requireAdmin();
  const [blocks, to] = await Promise.all([listBlocks(supabase), adminLinker()]);
  const groups = new Map<string, typeof blocks>();
  for (const b of blocks) {
    const g = groupOf(b.key);
    groups.set(g, [...(groups.get(g) ?? []), b]);
  }
  return (
    <>
      <PageHeader
        title="Content blocks"
        description="Every other piece of copy on the site: window chrome, terminal output, Alba's lines, the 404… Each form is generated from the block's schema."
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {[...groups].map(([group, list]) => (
          <section
            key={group}
            className="rounded-lg border border-line bg-surface"
          >
            <h2 className="border-b border-line px-3 py-2 font-mono text-xs text-muted">
              {group}
            </h2>
            <ul className="divide-y divide-line">
              {list.map((b) => (
                <li key={b.key}>
                  <Link
                    href={to(`/blocks/${encodeURIComponent(b.key)}`)}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-raised"
                  >
                    <span className="font-mono">{b.key}</span>
                    <span className="flex gap-1">
                      {LOCALES.map((l) => (
                        <Badge key={l} tone={b.locales[l] ? "ok" : "danger"}>
                          {l}
                        </Badge>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
