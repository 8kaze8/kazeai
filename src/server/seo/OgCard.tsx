import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import type { Accent } from "@/content/common";
import { createRng } from "@/engine/rng";
import { isPixelName, PIX_PATHS } from "@/features/os/ui/pixels";

/*
 * The KazeOS share card (1200×630, rendered by next/og): a desktop window
 * on the night sky, the page's title in Jersey 10 and its pixel icon.
 * Every word on it is page data; colours and pixel art are code-owned
 * (styles/tokens.css, features/os/ui/pixels.ts).
 */

const C = {
  deep: "#0a1717",
  night: "#081212",
  surface: "#152a2a",
  line: "#2f5a57",
  ink: "#e8f6f3",
  dim: "#a3c4bf",
} as const;

const ACCENT: Record<Accent, string> = {
  cyan: "#25f4f4",
  amber: "#ffc061",
  lilac: "#bda0ff",
  coral: "#ff7566",
  sky: "#8fc1ff",
  mint: "#7ee6a1",
  rose: "#ff9ec4",
  lime: "#cdf463",
};

/** Jersey 10 + IBM Plex Mono as TTF (Satori reads no woff2), read once. */
async function fontFiles(): Promise<[Uint8Array, Uint8Array]> {
  // Cached: a file read during a prerender is uncached I/O, which would
  // make the image dynamic instead of being built ahead.
  "use cache";
  cacheLife("max");
  const dir = join(process.cwd(), "src/app/fonts/og");
  const [display, mono] = await Promise.all([
    readFile(join(dir, "Jersey10-400.ttf")),
    readFile(join(dir, "IBMPlexMono-500.ttf")),
  ]);
  return [new Uint8Array(display), new Uint8Array(mono)];
}

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 500 };

/** The bytes as their own ArrayBuffer (a view may sit in a larger one). */
const own = (bytes: Uint8Array): ArrayBuffer => {
  const out = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(out).set(bytes);
  return out;
};

export async function ogFonts(): Promise<OgFont[]> {
  const [display, mono] = await fontFiles();
  return [
    { name: "Jersey 10", data: own(display), weight: 400 },
    { name: "Plex Mono", data: own(mono), weight: 500 },
  ];
}

/** Cuts at a word boundary and adds an ellipsis. */
export function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:·–-]+$/, "")}…`;
}

/** Title size by length: short titles fill the card, long ones wrap. */
const titleSize = (t: string) =>
  t.length <= 18 ? 120 : t.length <= 32 ? 96 : t.length <= 56 ? 76 : 64;

export interface OgCardProps {
  siteName: string;
  /** "kazeai.dev/en/quests/…" */
  address: string;
  kicker: string;
  heading: string;
  description: string;
  icon: string;
  accent: Accent;
  /** Footer: "Kadir Zeyrek (Kaze)" and the role. */
  name: string;
  role: string;
}

export function OgCard(p: OgCardProps) {
  const acc = ACCENT[p.accent];
  const [solid, tone] = PIX_PATHS[isPixelName(p.icon) ? p.icon : "quests"];
  const rng = createRng(p.heading.length * 131 + p.icon.length);
  const stars = Array.from({ length: 28 }, (_, i) => ({
    x: Math.floor(rng() * 1180),
    y: Math.floor(rng() * 600),
    s: rng() > 0.8 ? 6 : 4,
    o: 0.25 + rng() * 0.5,
    i,
  }));
  const heading = clip(p.heading, 90);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: C.night,
        fontFamily: "Plex Mono",
        color: C.ink,
        position: "relative",
      }}
    >
      {stars.map((s) => (
        <div
          key={s.i}
          style={{
            position: "absolute",
            left: s.x,
            top: s.y,
            width: s.s,
            height: s.s,
            background: C.ink,
            opacity: s.o,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: 40,
          top: 36,
          right: 40,
          bottom: 36,
          display: "flex",
          flexDirection: "column",
          background: C.deep,
          border: `6px solid ${C.line}`,
          boxShadow: `12px 12px 0 ${C.surface}`,
        }}
      >
        <div
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            background: C.surface,
            borderBottom: `6px solid ${C.line}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 18, height: 18, background: acc }} />
            <div
              style={{
                fontFamily: "Jersey 10",
                fontSize: 40,
                color: ACCENT.cyan,
              }}
            >
              {p.siteName}
            </div>
          </div>
          <div style={{ fontSize: 22, color: C.dim }}>{p.address}</div>
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            padding: "28px 48px",
            gap: 40,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <div style={{ fontSize: 26, color: acc, letterSpacing: 1 }}>
              {clip(p.kicker, 48)}
            </div>
            <div
              style={{
                fontFamily: "Jersey 10",
                fontSize: titleSize(heading),
                lineHeight: 0.95,
                marginTop: 14,
                color: C.ink,
              }}
            >
              {heading}
            </div>
            <div
              style={{
                fontSize: 24,
                lineHeight: 1.4,
                marginTop: 22,
                color: C.dim,
              }}
            >
              {clip(p.description, 130)}
            </div>
          </div>
          <div
            style={{
              width: 264,
              height: 264,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: C.surface,
              border: `6px solid ${acc}`,
            }}
          >
            <svg
              width="216"
              height="216"
              viewBox="0 0 12 12"
              shapeRendering="crispEdges"
            >
              <path fill={acc} d={solid} />
              <path fill={acc} opacity="0.45" d={tone} />
            </svg>
          </div>
        </div>
        <div
          style={{
            height: 52,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            borderTop: `6px solid ${C.line}`,
            fontSize: 22,
            color: C.dim,
          }}
        >
          <div>{p.name}</div>
          <div>{clip(p.role, 52)}</div>
        </div>
      </div>
    </div>
  );
}
