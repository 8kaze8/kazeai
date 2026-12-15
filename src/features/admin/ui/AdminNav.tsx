"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./primitives";
import { useAdminHref } from "./providers";

const ITEMS = [
  { path: "/admin", label: "Dashboard" },
  { path: "/admin/profile", label: "Profile" },
  { path: "/admin/links", label: "Links" },
  { path: "/admin/quests", label: "Quests" },
  { path: "/admin/loot", label: "Loot" },
  { path: "/admin/timeline", label: "Timeline" },
  { path: "/admin/skills", label: "Skills" },
  { path: "/admin/posts", label: "Posts" },
  { path: "/admin/blocks", label: "Content blocks" },
  { path: "/admin/media", label: "Media & CV" },
] as const;

/** Sidebar on wide screens, a scrolling strip on narrow ones. */
export function AdminNav() {
  const href = useAdminHref();
  const pathname = usePathname();
  return (
    <nav aria-label="Admin sections" className="min-w-0">
      <ul className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:overflow-visible md:px-2 md:py-3">
        {ITEMS.map((item) => {
          const target = href(item.path);
          const active =
            item.path === "/admin"
              ? pathname === target
              : pathname === target || pathname.startsWith(`${target}/`);
          return (
            <li key={item.path} className="shrink-0">
              <Link
                href={target as Route}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "block rounded-md px-3 py-1.5 text-sm whitespace-nowrap",
                  active
                    ? "bg-raised text-accent"
                    : "text-muted hover:bg-raised/60 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
