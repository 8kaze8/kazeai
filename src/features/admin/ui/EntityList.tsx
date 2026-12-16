"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState, useTransition } from "react";
import { reorderLinks } from "@/server/actions/links";
import { reorderLootItems } from "@/server/actions/loot";
import { reorderPosts } from "@/server/actions/posts";
import { reorderQuests } from "@/server/actions/quests";
import { reorderSkills } from "@/server/actions/skills";
import { reorderTimelineEntries } from "@/server/actions/timeline";
import type { ContentLocale } from "@/content/common";
import { ENTITIES, LOCALES, type EntityName } from "../model/entities";
import type { ActionResult } from "../model/result";
import type { ListRow } from "../server/queries";
import { Badge, PublishBadge, cx } from "./primitives";
import { useAdminHref, useToast } from "./providers";

const REORDER: Record<
  EntityName,
  (input: { ids: string[] }) => Promise<ActionResult>
> = {
  links: reorderLinks,
  quests: reorderQuests,
  loot: reorderLootItems,
  timeline: reorderTimelineEntries,
  skills: reorderSkills,
  posts: reorderPosts,
};

/**
 * The rows of one entity in display order, with move up/down (saved
 * through the `reorder` RPC). Remount with a new `key` when the server
 * order changes.
 */
export function EntityList({
  entity,
  rows,
  orderNote,
}: {
  entity: EntityName;
  rows: ListRow[];
  /** Explains how the site orders this entity, when not by position. */
  orderNote?: string;
}) {
  const href = useAdminHref();
  const toast = useToast();
  const [order, setOrder] = useState(rows);
  const [pending, start] = useTransition();

  const move = (from: number, to: number) => {
    const next = [...order];
    const [row] = next.splice(from, 1);
    if (!row) return;
    next.splice(to, 0, row);
    const previous = order;
    setOrder(next);
    start(async () => {
      try {
        const result = await REORDER[entity]({ ids: next.map((r) => r.id) });
        if (!result.ok) {
          setOrder(previous);
          toast.error(result.error);
        }
      } catch {
        setOrder(previous);
        toast.error("The new order was not saved. Try again.");
      }
    });
  };

  if (order.length === 0) {
    return (
      <p className="text-sm text-muted">
        No {ENTITIES[entity].label.toLowerCase()} yet.
      </p>
    );
  }

  const title = (row: ListRow) =>
    row.translations.en?.title ??
    LOCALES.map((l: ContentLocale) => row.translations[l]?.title).find(
      Boolean,
    ) ??
    row.key;

  return (
    <div className="flex flex-col gap-2">
      {orderNote ? <p className="text-xs text-muted">{orderNote}</p> : null}
      <ol
        aria-busy={pending}
        className={cx(
          "divide-y divide-line rounded-lg border border-line bg-surface",
          pending && "opacity-80",
        )}
      >
        {order.map((row, i) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2"
          >
            <span className="w-6 text-right text-xs text-muted tabular-nums">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <Link
                href={href(`/admin/${entity}/${row.id}`) as Route}
                className="truncate text-sm font-medium text-ink hover:text-accent"
              >
                {title(row)}
              </Link>
              <span className="truncate font-mono text-[11px] text-muted">
                {row.key}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {row.meta.map((m) => (
                <Badge key={m}>{m}</Badge>
              ))}
              {row.status === "draft" ? (
                <Badge tone="warn" title="The base row is a draft">
                  hidden
                </Badge>
              ) : null}
              {LOCALES.map((l) => (
                <span key={l} className="flex items-center gap-1">
                  <span className="text-[10px] text-muted uppercase">{l}</span>
                  <PublishBadge
                    state={row.translations[l]?.state ?? "missing"}
                    title={row.translations[l]?.publishedAt ?? undefined}
                  />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                disabled={pending || i === 0}
                onClick={() => move(i, i - 1)}
                className="rounded px-2 py-1 text-sm text-muted hover:text-ink disabled:opacity-30"
                aria-label={`Move ${row.key} up`}
              >
                ↑
              </button>
              <button
                type="button"
                disabled={pending || i === order.length - 1}
                onClick={() => move(i, i + 1)}
                className="rounded px-2 py-1 text-sm text-muted hover:text-ink disabled:opacity-30"
                aria-label={`Move ${row.key} down`}
              >
                ↓
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
