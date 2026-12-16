"use client";
/**
 * Fresh loot (os.js `KOS.grant`, P-LOOT-04/05): an amber card under the top
 * bar, every new item in one toast, replacing the previous one, 3.6 s.
 */
import { useEffect, useState } from "react";
import { fill } from "@/content/fill";
import type { Block } from "@/content/blocks";
import { useBusEvent } from "@/features/os/ui/hooks";
import type { LootCard } from "@/features/os/model/copy";

export function LootToast({
  loot,
  copy,
}: {
  loot: readonly LootCard[];
  copy: Block<"loot.copy">;
}) {
  const [toast, setToast] = useState<{ id: number; items: LootCard[] } | null>(
    null,
  );
  useBusEvent("loot", ({ keys }) => {
    const items = keys
      .map((k) => loot.find((l) => l.key === k))
      .filter((l): l is LootCard => !!l);
    if (items.length) setToast((t) => ({ id: (t?.id ?? 0) + 1, items }));
  });
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div key={toast.id} className="toast" role="status">
      {toast.items.map((l) => (
        <span key={l.key}>
          <b>{l.name}</b>
          {fill(copy.toast, { tier: copy.tiers[l.tier], value: l.value })}
        </span>
      ))}
    </div>
  );
}
