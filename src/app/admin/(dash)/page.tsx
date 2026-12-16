import type { Metadata } from "next";
import Link from "next/link";
import {
  ENTITIES,
  ENTITY_NAMES,
  LOCALE_LABELS,
  LOCALES,
} from "@/features/admin/model/entities";
import {
  getProfile,
  listBlocks,
  listEntity,
  statsOf,
} from "@/features/admin/server/queries";
import { Badge, PageHeader, Panel } from "@/features/admin/ui/primitives";
import { requireAdmin } from "@/server/auth/admin";
import { adminLinker } from "@/features/admin/server/base";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const [stats, blocks, profile] = await Promise.all([
    Promise.all(
      ENTITY_NAMES.map(async (e) => statsOf(e, await listEntity(supabase, e))),
    ),
    listBlocks(supabase),
    getProfile(supabase),
  ]);
  const to = await adminLinker();

  const attention = stats.flatMap((s) => [
    ...s.drafts.map((row) => ({ s, row, why: "status is Draft (hidden)" })),
    ...LOCALES.flatMap((l) => [
      ...s.missing[l].map((row) => ({
        s,
        row,
        why: `no ${LOCALE_LABELS[l]} version`,
      })),
      ...s.unpublished[l].map((row) => ({
        s,
        row,
        why: `${LOCALE_LABELS[l]} is not published`,
      })),
    ]),
  ]);
  const blocksMissing = LOCALES.map((l) => ({
    locale: l,
    keys: blocks.filter((b) => !b.locales[l]).map((b) => b.key),
  }));

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Everything on the site, in both languages. Drafts and gaps first."
      />
      <div className="flex flex-col gap-4">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((s) => (
            <li key={s.entity}>
              <Link
                href={to(`/${s.entity}`)}
                className="flex h-full flex-col gap-2 rounded-lg border border-line bg-surface p-3 hover:border-accent/60"
              >
                <span className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold">
                    {ENTITIES[s.entity].label}
                  </span>
                  <span className="text-lg font-semibold tabular-nums">
                    {s.total}
                  </span>
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {s.drafts.length > 0 ? (
                    <Badge tone="warn">{s.drafts.length} hidden</Badge>
                  ) : null}
                  {LOCALES.map((l) =>
                    s.missing[l].length > 0 ? (
                      <Badge key={`m-${l}`} tone="danger">
                        {s.missing[l].length} missing {l.toUpperCase()}
                      </Badge>
                    ) : null,
                  )}
                  {LOCALES.map((l) =>
                    s.unpublished[l].length > 0 ? (
                      <Badge key={`u-${l}`} tone="warn">
                        {s.unpublished[l].length} draft {l.toUpperCase()}
                      </Badge>
                    ) : null,
                  )}
                  {s.drafts.length === 0 &&
                  LOCALES.every(
                    (l) =>
                      s.missing[l].length === 0 &&
                      s.unpublished[l].length === 0,
                  ) ? (
                    <Badge tone="ok">all live</Badge>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={to("/blocks")}
              className="flex h-full flex-col gap-2 rounded-lg border border-line bg-surface p-3 hover:border-accent/60"
            >
              <span className="flex items-baseline justify-between">
                <span className="text-sm font-semibold">Content blocks</span>
                <span className="text-lg font-semibold tabular-nums">
                  {blocks.length}
                </span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {blocksMissing.map(({ locale, keys }) =>
                  keys.length > 0 ? (
                    <Badge key={locale} tone="danger">
                      {keys.length} missing {locale.toUpperCase()}
                    </Badge>
                  ) : null,
                )}
                {blocksMissing.every((b) => b.keys.length === 0) ? (
                  <Badge tone="ok">complete</Badge>
                ) : null}
              </span>
            </Link>
          </li>
          <li>
            <Link
              href={to("/profile")}
              className="flex h-full flex-col gap-2 rounded-lg border border-line bg-surface p-3 hover:border-accent/60"
            >
              <span className="text-sm font-semibold">Profile</span>
              <span className="flex flex-wrap gap-1.5">
                {LOCALES.map((l) => {
                  const t = profile.translations[l];
                  return (
                    <Badge
                      key={l}
                      tone={!t ? "danger" : t.publishedAt ? "ok" : "warn"}
                    >
                      {l.toUpperCase()}{" "}
                      {!t ? "missing" : t.publishedAt ? "live" : "draft"}
                    </Badge>
                  );
                })}
              </span>
            </Link>
          </li>
        </ul>

        <Panel title="Needs attention">
          {attention.length === 0 ? (
            <p className="text-sm text-muted">
              Nothing: every item has both languages and nothing waits as a
              draft.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {attention.slice(0, 50).map(({ s, row, why }) => (
                <li
                  key={`${s.entity}-${row.id}-${why}`}
                  className="flex flex-wrap items-center gap-2 py-1.5 text-sm"
                >
                  <Badge>{ENTITIES[s.entity].singular}</Badge>
                  <Link
                    href={to(`/${s.entity}/${row.id}`)}
                    className="font-medium hover:text-accent"
                  >
                    {row.translations.en?.title ?? row.key}
                  </Link>
                  <span className="text-xs text-muted">{why}</span>
                  {row.status === "draft" ? (
                    <Badge tone="warn">hidden</Badge>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {blocksMissing.some((b) => b.keys.length > 0) ? (
            <p className="mt-3 text-xs text-muted">
              Blocks without a translation fall back to English:{" "}
              {blocksMissing
                .flatMap((b) => b.keys.map((k) => `${k} (${b.locale})`))
                .join(", ")}
            </p>
          ) : null}
        </Panel>
      </div>
    </>
  );
}
