import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "404 — You shall not pass",
  robots: { index: false },
};

/**
 * Served (with a real 404 status) for any URL that matches no route. It
 * renders outside every layout, so it carries its own document. Bilingual on
 * purpose: an unmatched URL has no trustworthy locale.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <main>
          <h1>You shall not pass.</h1>
          <p>This path does not exist. Not even in Middle-earth.</p>
          <p lang="tr">Böyle bir yol yok. Orta Dünya&apos;da bile.</p>
          <p>
            <Link href="/en">Back to the desk</Link> ·{" "}
            <Link href="/tr" lang="tr">
              Masaya dön
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
