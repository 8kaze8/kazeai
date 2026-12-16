import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ENTITIES, type EntityName } from "../model/entities";
import type { ListRow } from "../server/queries";
import { EntityList } from "./EntityList";
import { PageHeader } from "./primitives";

/*
 * Server-rendered page frames shared by the entity routes. The route files
 * stay responsible for requireAdmin() and for loading their data.
 */

export function BackLink({
  href,
  children,
}: {
  href: Route;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="self-start text-xs text-muted hover:text-accent"
    >
      ← {children}
    </Link>
  );
}

export function EntityListPage({
  entity,
  rows,
  description,
  create,
  orderNote,
}: {
  entity: EntityName;
  rows: ListRow[];
  description: ReactNode;
  create: ReactNode;
  orderNote?: string;
}) {
  return (
    <>
      <PageHeader
        title={ENTITIES[entity].label}
        description={description}
        actions={create}
      />
      <EntityList
        // A new server order remounts the list with it.
        key={rows.map((r) => `${r.id}:${r.sortOrder}`).join(",")}
        entity={entity}
        rows={rows}
        orderNote={orderNote}
      />
    </>
  );
}

export function EntityEditHeader({
  entity,
  title,
  entityKey,
  back,
}: {
  entity: EntityName;
  title: string;
  entityKey: string;
  back: Route;
}) {
  return (
    <PageHeader
      back={<BackLink href={back}>{ENTITIES[entity].label}</BackLink>}
      title={title}
      description={
        <span>
          {ENTITIES[entity].singular} · key{" "}
          <code className="font-mono text-ink">{entityKey}</code>
        </span>
      }
    />
  );
}
