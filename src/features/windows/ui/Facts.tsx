/** A facts list: two columns (amber term) on desktop, stacked on mobile
 *  (content.js `facts`, P-VIEW-12). Server- and client-safe. */
import type { Fact } from "@/content/common";

export function Facts({ items }: { items: readonly Fact[] }) {
  return (
    <dl className="facts">
      {items.map((f) => (
        <div key={f.term}>
          <dt>{f.term}</dt>
          <dd>{f.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
