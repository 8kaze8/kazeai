"use client";
/**
 * A row of buttons to other views (the Creative Factory's "Make your own
 * ad", "Creative DNA", …). Routes are links; app windows (Ad Forge) open
 * through the window manager. The first one is the main action.
 */
import { Link } from "@/i18n/link";
import { useWindowsApi } from "@/features/windows/ui/context";
import type { AppId } from "@/features/windows/model/views";

export type RelatedItem =
  | { label: string; href: string; app?: undefined }
  | { label: string; app: AppId; href?: undefined };

export function RelatedRow({ items }: { items: readonly RelatedItem[] }) {
  const wm = useWindowsApi();
  if (!items.length) return null;
  return (
    <div className="row noprint">
      {items.map((it, i) => {
        const cls = i === 0 ? "btn main" : "btn";
        return it.app ? (
          <button
            key={it.label}
            type="button"
            className={cls}
            onClick={(e) => wm.openApp(it.app, e.currentTarget)}
          >
            {it.label}
          </button>
        ) : (
          <Link key={it.label} className={cls} href={it.href}>
            {it.label}
          </Link>
        );
      })}
    </div>
  );
}
