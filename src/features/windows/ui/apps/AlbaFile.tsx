/** alba.personnel (content.js `V.alba`, P-VIEW-11). */
import type { ShellCopy } from "@/features/os/model/copy";
import { Facts } from "../Facts";

export function AlbaFile({ copy }: { copy: ShellCopy["albaFile"] }) {
  return (
    <>
      <h2 tabIndex={-1}>{copy.heading}</h2>
      <p className="meta">{copy.meta}</p>
      <h3>{copy.review.heading}</h3>
      <Facts items={copy.review.items} />
    </>
  );
}
