/**
 * Alba as talent: the same skeleton that walks on the desktop, posing for a
 * still (ad.js `still`). Used by Ad Forge, the nat-20 eclipse silhouette and
 * the neofetch ASCII logo. Results are cached per pose/scale/coat.
 */
import { makeCanvas } from "@/engine/canvas";
import type { CoatName } from "@/features/os/model/bus";
import { Cat } from "./cat";
import { POSES, type PoseName } from "./poses";
import { restTail } from "./rig";
import type { CatState, Surface } from "./types";

export interface AlbaStill {
  /** Full raster; the cat occupies the box (x, y, w, h). */
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StillOptions {
  pose: PoseName;
  /** Art pixels per cat unit. */
  scale: number;
  coat?: CoatName;
}

const GROUND: Surface = { key: "still", x1: 0, x2: 0, y: 0 };
const cache = new Map<string, AlbaStill>();
let model: Cat | null = null;

export function renderAlbaStill({
  pose,
  scale: k,
  coat = "tabby",
}: StillOptions): AlbaStill {
  const key = `${pose}${k.toFixed(2)}${coat}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (!model) model = new Cat({ layer: null, unit: 1 });
  const m = model;
  if (m.coatName !== coat) m.recoat(coat);
  const q = POSES[pose];
  m.setRaster(k, 1);
  m.U = k;
  m.p = { ...q, eye: pose === "loaf" ? 0.9 : 1 };
  const state: CatState =
    pose === "stalk" || pose === "air"
      ? "stalk"
      : pose === "angry"
        ? "angry"
        : "sit";
  m.state = state;
  m.t = 0;
  m.spinT = 0;
  m.sway = 0;
  m.surf = pose === "air" ? null : GROUND;
  m.air = pose === "air" ? 1 : 0;
  m.vy = -300;
  m.flip = m.dir = 1;
  m.sq = 0;
  m.mv = 0;
  m.paw = 0;
  m.lx = 0.5;
  m.ly = -0.1;
  m.time = 1;
  m.run = 0;
  m.stride = 17;
  m.duty = 0.6;
  m.cycle = 0;
  m.vx = 0;
  m.tail = restTail(q);
  m.render();
  const c = makeCanvas(m.W, m.H);
  const x = c.getContext("2d");
  if (!x) throw new Error("2D canvas context unavailable");
  x.drawImage(m.cv, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let x0 = 1e9;
  let x1 = 0;
  let y0 = 1e9;
  let y1 = 0;
  for (let y = 0; y < c.height; y++)
    for (let X = 0; X < c.width; X++)
      if (d[(y * c.width + X) * 4 + 3]) {
        x0 = Math.min(x0, X);
        x1 = Math.max(x1, X);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const out: AlbaStill = {
    canvas: c,
    x: x0,
    y: y0,
    w: x1 - x0 + 1,
    h: y1 - y0 + 1,
  };
  cache.set(key, out);
  return out;
}
