/**
 * The one place structured data is written into a page. React renders a
 * `<script>`'s text child as-is (no HTML escaping), so the JSON goes in as
 * a child, never through innerHTML; `serializeJsonLd` escapes `<`, `>` and
 * `&`, so no value can end the element. The type is not executable, so the
 * static CSP does not apply to it.
 */
import { serializeJsonLd, type JsonLdGraph } from "./jsonld";

export function JsonLd({ data }: { data: JsonLdGraph }) {
  return <script type="application/ld+json">{serializeJsonLd(data)}</script>;
}
