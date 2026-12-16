/**
 * Alba: a procedurally animated cat (alba.js `KOS.Alba`), ported as-is.
 *
 * Skeleton + springs + inverse kinematics, drawn as vectors into a small
 * canvas every frame, then snapped to a fixed palette with a black and cyan
 * outline. Pixel-art look, display-rate motion. No sprite sheets.
 *
 * P-DEC-01 additions (old-site interactions) live here too: `held` (drag &
 * drop with a pendulum sway), `hiss` (angry mode with a red aura), the
 * curious look on hover and the "Mrrow?" double click.
 */
import { clamp, DEG, lerp } from "@/engine/math";
import type { CoatName } from "@/features/os/model/bus";
import { COATS, EYE, RIM, type Coat } from "./coats";
import {
  createPalette,
  finishPixels,
  type Palette,
  type Whisker,
} from "./palette";
import { POSES, POSE_KEYS, type PoseName, type PoseParams } from "./poses";
import {
  ik,
  mix,
  stepPose,
  stepSquash,
  stepTail,
  TAIL_SEGMENTS,
  type Pt,
} from "./rig";
import type { CatEnv, CatState, Meal, Surface, Toy } from "./types";
import { hexToRgb, packRgba } from "@/engine/math";

const ANGRY: ReadonlySet<CatState> = new Set(["angry", "hiss"]);
const HUNT: ReadonlySet<CatState> = new Set([
  "chase",
  "stalk",
  "wiggle",
  "air",
  "bat",
]);
const NO_TOUCH: ReadonlySet<CatState> = new Set([
  "air",
  "prep",
  "eat",
  "tobowl",
]);
const IDLE: ReadonlySet<CatState> = new Set(["sit", "loaf", "groom", "walk"]);
const CURIOUS_OK: ReadonlySet<CatState> = new Set([
  "sit",
  "loaf",
  "groom",
  "walk",
  "pet",
]);

/** Behaviour state → drawn pose (`map` in `animate`). */
function poseFor(st: CatState, sp: number, petPose: PoseName): PoseName {
  switch (st) {
    case "sleep":
    case "peek":
      return "sleep";
    case "stretch":
      return "stretch";
    case "sit":
    case "groom":
    case "dizzy":
    case "bat":
      return "sit";
    case "eat":
      return "eat";
    case "tobowl":
      return sp > 120 ? "run" : "stand";
    case "loaf":
      return "loaf";
    case "walk":
      return "stand";
    case "chase":
      return sp > 120 ? "run" : sp > 14 ? "stand" : "stalk";
    case "stalk":
    case "wiggle":
      return "stalk";
    case "prep":
    case "land":
      return "land";
    case "air":
    case "held":
      return "air";
    case "pet":
      return petPose;
    case "angry":
    case "hiss":
      return "angry";
  }
}

const zeroPose = (): PoseParams => {
  const o = {} as PoseParams;
  for (const k of POSE_KEYS) o[k] = 0;
  return o;
};

/** Minimal environment for a cat that only renders (stills, the love sheet). */
export const STILL_ENV: CatEnv = {
  still: () => true,
  small: () => false,
  vw: () => 0,
  vh: () => 0,
  toy: () => ({ x: 0, y: 0, speed: 0, active: false }),
  surfaces: () => [],
  under: () => undefined,
  perch: () => null,
  low: () => false,
  topWinTop: () => null,
  knock: () => {},
  fx: () => {},
  event: () => {},
  swat: () => {},
  shake: () => {},
  layer: () => {},
  rnd: Math.random,
};

export interface CatOptions {
  /** Where her canvas goes; null = detached (still renders). */
  layer: HTMLElement | null;
  unit: number;
  start?: CatState;
  coat?: CoatName;
  env?: CatEnv;
}

export class Cat {
  readonly cv: HTMLCanvasElement;
  private readonly c: CanvasRenderingContext2D;
  private readonly env: CatEnv;
  coatName: CoatName = "tabby";
  coat: Coat = COATS.tabby;
  private pal: Palette = createPalette(COATS.tabby);
  p: PoseParams;
  v: PoseParams = zeroPose();
  tail: number[] = Array<number>(TAIL_SEGMENTS).fill(150 * DEG);
  tv: number[] = Array<number>(TAIL_SEGMENTS).fill(0);
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  dir = 1;
  flip = 1;
  cycle = 0;
  run = 0;
  mv = 0;
  air = 0;
  sq = 0;
  sqv = 0;
  lx = 0;
  ly = 0;
  blink = 2;
  time = 0;
  pets = 0;
  paw = 0;
  caught = 0;
  alert = 0;
  stride = 17;
  duty = 0.6;
  surf: Surface | null = null;
  state: CatState;
  t = 0;
  dur = 3;
  U = 1;
  px = 2;
  K = 0.5;
  W = 1;
  H = 1;
  OX = 0;
  OY = 0;
  private M: Uint8Array = new Uint8Array(1);
  private cool: Record<string, number> = {};
  private lastPet = 0;
  petPose: PoseName = "sit";
  private goal: Surface | null = null;
  private goalX = 0;
  goalKey: string | null = null;
  spinT = 0;
  private stun = 0;
  private walkX = 0;
  meal: Meal | null = null;
  private toyNow: Toy | null = null;
  private zi = -1;
  /* P-DEC-01 */
  /** Pendulum sway while held (radians, screen space). */
  sway = 0;
  private swayV = 0;
  /** Pointer hovering her (mouse), page coords; null when not. */
  hover: { x: number; y: number } | null = null;
  /** Curious look amount 0…1 (eased). */
  curious = 0;
  /* P-DEC-11: the Word Wall and the shout (set by features/shout) */
  /** Ears back, tail puffed, 0…1: a little more per learned word. */
  charge = 0;
  /** Drawing breath (head back, eyes narrow), 0…1. */
  inhale = 0;
  /** The shout itself (head forward, mouth open), 0…1. */
  roar = 0;
  /** Seconds of sniffing left (nose down, twitching). */
  sniff = 0;
  /** A scripted moment: the toys and the window perch are ignored. */
  script = false;
  /* P-DEC-14: Casper's stars (set by features/casper) */
  /** Seconds left of sitting and looking up at `gaze` (page px). */
  stargaze = 0;
  gaze: { x: number; y: number } | null = null;
  private walkV = 62;

  constructor(o: CatOptions) {
    this.env = o.env ?? STILL_ENV;
    this.cv = document.createElement("canvas");
    const c = this.cv.getContext("2d", { willReadFrequently: true });
    if (!c) throw new Error("2D canvas context unavailable");
    this.c = c;
    o.layer?.append(this.cv);
    this.cv.setAttribute("aria-hidden", "true");
    this.recoat(o.coat ?? "tabby");
    this.state = o.start ?? "sleep";
    const start = (o.start ?? "sleep") as string;
    this.p = { ...(start in POSES ? POSES[start as PoseName] : POSES.sleep) };
    this.resize(o.unit);
  }

  /** Change coats without changing cats. */
  recoat(k: CoatName): void {
    this.coatName = k;
    this.coat = COATS[k];
    this.pal = createPalette(this.coat);
  }

  resize(u: number): void {
    this.U = u;
    this.px = u < 1.8 ? 1.5 : 2;
    this.K = u / this.px;
    this.setRaster(this.K, this.px);
  }

  /** Canvas raster for scale k (art px per cat unit) at `px` CSS px each. */
  setRaster(k: number, px: number): void {
    this.px = px;
    this.K = k;
    this.W = Math.ceil(230 * k);
    this.H = Math.ceil(160 * k);
    this.OX = Math.round(115 * k);
    this.OY = Math.round(144 * k);
    this.cv.width = this.W;
    this.cv.height = this.H;
    this.cv.style.width = `${this.W * px}px`;
    this.cv.style.height = `${this.H * px}px`;
    this.M = new Uint8Array(this.W * this.H);
  }

  go(s: CatState, d = 1): void {
    this.state = s;
    this.t = 0;
    this.dur = d;
  }

  private cd(k: string, s: number): boolean {
    if ((this.cool[k] ?? 0) > this.time) return false;
    this.cool[k] = this.time + s;
    return true;
  }

  box() {
    const U = this.U;
    const h = (this.state === "sleep" || this.state === "loaf" ? 42 : 80) * U;
    return {
      x1: this.x - 34 * U,
      x2: this.x + 34 * U,
      y1: this.y - h,
      y2: this.y,
    };
  }

  place(s: Surface, x: number): void {
    this.surf = s;
    this.x = x;
    this.y = s.y;
  }

  get busy(): boolean {
    return NO_TOUCH.has(this.state);
  }

  get angry(): boolean {
    return ANGRY.has(this.state);
  }

  /** A toy is in play right now (the laser dot, the yarn, a lure). */
  get playing(): boolean {
    return !!this.toyNow?.active;
  }

  /* ── touch ── */
  /** Click/tap: purr. More than 6 in a row: angry. `puff` overrides the
   *  purr word (P-DEC-01 "Mrrow?"). Returns false when ignored. */
  pet(puff?: string): boolean {
    if (
      NO_TOUCH.has(this.state) ||
      this.state === "held" ||
      this.state === "hiss"
    )
      return false;
    const o = this.env;
    this.pets += 1;
    this.lastPet = this.time;
    if (this.pets > 6) {
      this.pets = 0;
      this.go("angry", 1.1);
      o.fx("hss", this.x, this.y - 84 * this.U);
      o.event("angry");
      return true;
    }
    if (this.state !== "pet")
      this.petPose =
        this.state === "sleep" || this.state === "loaf" ? "loaf" : "sit";
    this.go("pet", 1.8);
    o.fx(
      puff ?? (o.rnd() < 0.5 ? "prrr" : "mrrp"),
      this.x + this.dir * 14 * this.U,
      this.y - (this.petPose === "sit" ? 86 : 56) * this.U,
    );
    o.event(puff ? "mrrow" : "pet");
    return true;
  }

  /** P-DEC-01: angry mode (`HISSSS!`) for `secs`. */
  hiss(text: string, secs = 2.5): boolean {
    if (NO_TOUCH.has(this.state) || this.state === "held") return false;
    this.pets = 0;
    this.go("hiss", secs);
    this.env.fx(text, this.x - 40 * this.U, this.y - 96 * this.U);
    this.env.event("hiss");
    return true;
  }

  wake(): void {
    if (this.state === "sleep") {
      this.go("peek", 0.6);
      this.env.event("wake");
    }
  }

  /**
   * Walk along the surface she stands on to `x` (P-DEC-11), at `speed` cat
   * units per second (her stroll is 62). False when she cannot right now
   * (in the air, eating, held, hissing).
   */
  walkTo(x: number, speed = 62): boolean {
    const S = this.surf;
    if (
      !S ||
      this.meal ||
      NO_TOUCH.has(this.state) ||
      this.state === "held" ||
      this.state === "hiss"
    )
      return false;
    const U = this.U;
    this.walkX = clamp(
      x,
      S.x1 + 34 * U,
      Math.max(S.x1 + 34 * U, S.x2 - 34 * U),
    );
    this.walkV = speed;
    this.dir = Math.sign(this.walkX - this.x) || this.dir;
    this.go("walk", 9);
    return true;
  }

  /** A backflip, for natural twenties. */
  trick(): void {
    if (!this.surf || this.env.still()) return;
    const v = 1250;
    this.spinT = (2 * v) / 2500;
    this.surf = null;
    this.vy = -v;
    this.vx = 0;
    this.goalKey = null;
    this.go("air", 9);
  }

  /* ── P-DEC-01: drag and drop ── */
  grab(): boolean {
    if (NO_TOUCH.has(this.state) || this.state === "held") return false;
    this.surf = null;
    this.goalKey = null;
    this.vx = this.vy = 0;
    /* picked up: a small swing to start with */
    this.sway = 0;
    this.swayV = this.env.still() ? 0 : -2.4 * this.dir;
    this.spinT = 0;
    this.go("held", 1e9);
    this.env.event("grab");
    return true;
  }

  /** Follow the hand: `ax` is the hand's horizontal acceleration (px/s²). */
  holdAt(
    x: number,
    y: number,
    vx: number,
    vy: number,
    ax: number,
    dt: number,
  ): void {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    if (this.env.still()) {
      this.sway = this.swayV = 0;
      return;
    }
    /* a pendulum hanging from the hand: the body lags behind the motion */
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.swayV += (-this.sway * 70 - this.swayV * 5.5 - ax * 0.0075) * h;
      this.sway += this.swayV * h;
    }
    this.sway = clamp(this.sway, -0.9, 0.9);
  }

  /** Let go: she falls (or flies, if thrown) and lands on her feet. */
  drop(vx: number, vy: number): void {
    if (this.state !== "held") return;
    this.sway = 0;
    this.swayV = 0;
    const o = this.env;
    if (o.still()) {
      const t: Toy = { x: this.x, y: this.y, speed: 0, active: false };
      const s = o.under(t) ?? o.surfaces()[0];
      if (s)
        this.place(s, clamp(this.x, s.x1 + 24 * this.U, s.x2 - 24 * this.U));
      this.vx = this.vy = 0;
      this.go("sit", 2);
    } else {
      this.vx = clamp(vx, -1400, 1400);
      this.vy = clamp(vy, -1400, 900);
      if (Math.abs(this.vx) > 30) this.dir = Math.sign(this.vx);
      this.sqv = -3;
      this.go("air", 9);
    }
    o.event("drop");
  }

  /* ── decisions ── */
  private hop(s: Surface, x: number, st: CatState = "prep"): void {
    const U = this.U;
    this.goal = s;
    this.goalX = clamp(
      x,
      s.x1 + 26 * U,
      Math.max(s.x1 + 26 * U, s.x2 - 26 * U),
    );
    this.dir = Math.sign(this.goalX - this.x) || this.dir;
    this.go(st, 0.17);
  }

  private launch(tx: number, ty: number, extra: number, key?: string): void {
    const g = 2500;
    const ap = Math.min(this.y, ty) - extra;
    const up = this.y - ap;
    this.vy = -Math.sqrt(2 * g * up);
    const T = -this.vy / g + Math.sqrt((2 * Math.max(0, ty - ap)) / g);
    this.vx = (tx - this.x) / Math.max(0.2, T);
    if (Math.abs(this.vx) > 30) this.dir = Math.sign(this.vx);
    this.goalKey = key ?? null;
    this.surf = null;
    this.sqv = -3;
    this.go("air", 9);
  }

  private rand(a: number, b: number): number {
    return a + this.env.rnd() * (b - a);
  }

  think(dt: number): void {
    const o = this.env;
    const toy = o.toy();
    const U = this.U;
    const S = this.surf;
    const dx = toy.x - this.x;
    const ax = Math.abs(dx);
    const hi = this.y - toy.y;
    const still = o.still();
    this.t += dt;
    if (this.time - this.lastPet > 2.5) this.pets = 0;
    this.toyNow = toy;
    const on = toy.active && !still && !this.script;
    const face = () => {
      if (ax > 10 * U) this.dir = Math.sign(dx);
    };
    let wantV = 0;
    let acc = 2200;
    const idle = IDLE.has(this.state);
    /* someone is reading: go and sit on the window, like every cat */
    const perch = o.perch();
    if (
      S &&
      !on &&
      !this.meal &&
      perch &&
      !this.script &&
      perch.key !== S.key &&
      (idle || this.state === "sleep") &&
      this.t > 0.4 &&
      this.cd("perch", 1.5)
    ) {
      if (still) {
        this.place(perch, lerp(perch.x1, perch.x2, 0.8));
        this.go("sit", 4);
      } else
        this.hop(
          perch,
          lerp(
            perch.x1,
            perch.x2,
            o.small() ? this.rand(0.42, 0.6) : this.rand(0.62, 0.85),
          ),
        );
    }
    /* food beats everything: walk to the bowl, wherever it is being served */
    if (
      this.meal &&
      this.surf &&
      this.state !== "prep" &&
      this.state !== "air" &&
      this.state !== "land" &&
      this.state !== "eat"
    ) {
      const m = this.meal;
      const x = m.x();
      const tg = o.surfaces().find((s) => s.key === m.key());
      if (tg) {
        const off = 45 * U;
        let side = this.x <= x ? -1 : 1;
        if (x + side * off < tg.x1 + 24 * U || x + side * off > tg.x2 - 24 * U)
          side = -side;
        const gx = x + side * off;
        if (tg.key !== this.surf.key) {
          if (still) this.place(tg, gx);
          else this.hop(tg, gx);
        } else {
          const d = gx - this.x;
          if (this.state !== "tobowl") this.go("tobowl");
          if (Math.abs(d) < 6 * U || this.t > 7 || still) {
            this.x = gx;
            this.vx = 0;
            this.dir = -side;
            this.go("eat", 3.4);
          } else {
            wantV = Math.sign(d) * clamp(Math.abs(d) * 5, 70 * U, 240 * U);
            this.dir = Math.sign(d);
          }
        }
      }
    }
    switch (this.state) {
      case "eat": {
        if (!this.meal) {
          this.go("sit", 1);
          break;
        }
        if (this.cd("nom", 0.55))
          o.fx("nom", this.x + this.dir * 34 * U, this.y - 52 * U);
        this.meal.progress(Math.min(1, this.t / this.dur));
        if (this.t > this.dur) {
          const m = this.meal;
          this.meal = null;
          m.done();
          this.petPose = "sit";
          this.go("pet", 2.8);
          o.fx("prrr", this.x + this.dir * 14 * U, this.y - 88 * U);
          o.event("fed");
        }
        break;
      }
      case "sleep":
        if (this.t > 1.6 && this.cd("z", 1.9))
          o.fx("z", this.x + this.dir * 26 * U, this.y - 44 * U);
        if (on) {
          this.alert += dt * (ax < 260 * U ? 1.6 : 0.8);
          if (this.alert > 0.45) this.wake();
        } else this.alert = Math.max(0, this.alert - dt);
        break;
      case "peek":
        face();
        if (this.t > this.dur) this.go("stretch", 0.75);
        break;
      case "stretch":
        if (this.t > this.dur) {
          this.alert = 0;
          this.go("sit", this.rand(0.25, 0.5));
        }
        break;
      case "sit":
      case "loaf":
      case "groom":
      case "walk": {
        if (on) {
          if (this.state === "walk") this.go("sit", 0.1);
          face();
          if (this.t > (this.caught > 3 ? 2.6 : 0.28)) {
            if (this.caught > 3) this.caught = 0;
            const under = o.under(toy);
            if (S && under && under.key !== S.key && this.cd("hop", 0.5)) {
              this.hop(under, toy.x);
              break;
            }
            if (ax > 120 * U) this.go("chase");
            else if (hi > 95 * U) {
              if (this.cd("leap", 1.5)) this.go("wiggle", 0.45);
              else this.state = "sit";
            } else if (ax > 44 * U)
              this.go(toy.speed < 200 ? "stalk" : "chase");
            else if (this.cd("bat", 0.9)) this.go("bat", 0.75);
          }
          break;
        }
        if (this.state === "walk") {
          const d = this.walkX - this.x;
          wantV = Math.sign(d) * this.walkV * U;
          this.dir = Math.sign(d) || this.dir;
          if (Math.abs(d) < 8 * U || this.t > 7)
            this.go("sit", this.rand(1.5, 4));
          break;
        }
        if (this.t > this.dur && !still) {
          const r = o.rnd();
          if (this.state === "loaf") {
            if (r < 0.6) this.go("sleep");
            else this.go("sit", this.rand(2, 4));
          } else if (r < 0.34 && S && !perch) {
            this.walkX = clamp(
              this.x + this.rand(-200, 200) * U,
              S.x1 + 34 * U,
              S.x2 - 34 * U,
            );
            this.walkV = 62;
            this.go("walk");
          } else if (r < 0.62) this.go("groom", this.rand(1.6, 3));
          else this.go("loaf", this.rand(4, 8));
        }
        break;
      }
      case "chase": {
        if (!on) {
          this.go("sit", this.rand(1, 2));
          break;
        }
        face();
        const under = o.under(toy);
        if (
          S &&
          under &&
          under.key !== S.key &&
          this.t > 0.12 &&
          this.cd("hop", 0.45)
        ) {
          this.hop(under, toy.x);
          break;
        }
        wantV = Math.sign(dx) * clamp(ax * 4.5, 90 * U, 330 * U);
        acc = 2900;
        if (ax < 105 * U && toy.speed < 260 && hi < 95 * U) {
          this.go("stalk");
          break;
        }
        if (ax < 40 * U) {
          if (hi > 95 * U) this.go("sit", 0.5);
          else this.go("bat", 0.7);
        }
        break;
      }
      case "stalk":
        if (!on) {
          this.go("sit", 1.5);
          break;
        }
        face();
        wantV = ax > 76 * U ? Math.sign(dx) * 38 * U : 0;
        if (ax > 190 * U || toy.speed > 900) this.go("chase");
        else if (this.t > 0.35 && ax <= 96 * U)
          this.go("wiggle", this.rand(0.4, 0.75));
        else if (this.t > 1.5) this.go("wiggle", 0.4);
        break;
      case "wiggle":
        face();
        if (this.t > this.dur) {
          const high = hi > 60 * U;
          o.event("pounce");
          if (high)
            this.launch(toy.x, this.y, Math.min(hi - 28 * U, o.vh() * 0.55));
          else
            this.launch(
              this.x + clamp(dx, -260 * U, 260 * U),
              this.y,
              26 * U + ax * 0.16,
            );
        }
        break;
      case "prep":
        if (this.t > this.dur) {
          const g = this.goal;
          const s = g ? o.surfaces().find((q) => q.key === g.key) : undefined;
          if (s)
            this.launch(
              clamp(this.goalX, s.x1 + 16 * U, s.x2 - 16 * U),
              s.y,
              s.y < this.y ? 30 * U : 22 * U,
              s.key,
            );
          else this.go("sit", 1);
        }
        break;
      case "land":
        if (this.t > this.dur) {
          if (this.stun) {
            this.stun = 0;
            this.go("dizzy", 1.5);
            break;
          }
          if (on && ax < 50 * U && hi < 90 * U) {
            this.caught++;
            o.event("catch");
            this.go("bat", 0.9);
          } else if (on && this.caught < 4) this.go("chase");
          else this.go("sit", this.rand(1.5, 3));
        }
        break;
      case "bat":
        face();
        if (this.cd("swat", 0.24))
          o.swat(this.x + this.dir * 32 * U, this.y - 12 * U, this.dir);
        if (this.t > this.dur) this.go("sit", this.rand(0.6, 1.5));
        break;
      case "dizzy":
        if (this.t > this.dur) this.go("groom", 1.4);
        break;
      case "pet":
        if (this.t > this.dur)
          this.go(this.petPose === "loaf" ? "loaf" : "sit", this.rand(2, 4));
        break;
      case "angry":
        if (this.t > this.dur) this.go("sit", 2);
        break;
      case "hiss":
        if (this.t > this.dur) this.go("sit", 2);
        break;
      default:
        break;
    }
    if (this.surf) this.vx += clamp(wantV - this.vx, -acc * dt, acc * dt);
  }

  /* ── physics ── */
  move(dt: number): void {
    const o = this.env;
    const ss = o.surfaces();
    const U = this.U;
    if (this.surf) {
      const cur = this.surf;
      const s = ss.find((q) => q.key === cur.key);
      if (!s) {
        this.surf = null;
        this.vy = 0;
        this.goalKey = null;
        this.go("air", 9);
      } else {
        this.x += s.x1 - cur.x1;
        this.y = s.y;
        this.surf = s;
      }
    }
    const px = this.x;
    const py = this.y;
    this.x += this.vx * dt;
    if (!this.surf) {
      this.vy += 2500 * dt;
      this.y += this.vy * dt;
      if (this.vy > 0) {
        const goal = this.goalKey;
        const need = goal !== null && ss.some((s) => s.key === goal);
        const hit = ss
          .filter(
            (s) =>
              (s.key === "floor" || !need || s.key === goal) &&
              py <= s.y + 1 &&
              this.y >= s.y &&
              this.x > s.x1 - 10 * U &&
              this.x < s.x2 + 10 * U,
          )
          .sort((a, b) => a.y - b.y)[0];
        if (hit) {
          this.surf = hit;
          this.y = hit.y;
          this.sqv = clamp(this.vy / 180, 2, 7);
          this.vx *= 0.25;
          this.vy = 0;
          this.goalKey = null;
          this.spinT = 0;
          this.go("land", 0.2);
          o.event("land");
        }
      }
      if (this.y > o.vh() + 400) {
        const f = ss.find((s) => s.key === "floor");
        if (f) {
          this.y = f.y;
          this.surf = f;
        }
        this.vy = 0;
      }
    } else {
      const m = Math.min(22 * U, (this.surf.x2 - this.surf.x1) / 2);
      const a = this.surf.x1 + m;
      const b = this.surf.x2 - m;
      if (this.x < a || this.x > b) {
        this.x = clamp(this.x, a, b);
        this.vx = 0;
      }
    }
    const lo = 24 * U;
    const hiX = o.vw() - 24 * U;
    if (this.x < lo || this.x > hiX) {
      this.x = clamp(this.x, lo, hiX);
      if (!this.surf && Math.abs(this.vx) > 200) this.bonk(null);
      this.vx *= -0.3;
    }
    /* window edges are solid when you hit them fast enough */
    if (Math.abs(this.vx) > 250)
      for (const s of ss) {
        if (
          !s.win ||
          s.key === this.goalKey ||
          (this.surf && s.key === this.surf.key)
        )
          continue;
        const r = 26 * U;
        const t = this.y - 60 * U;
        const b = this.y - 14 * U;
        if (b < s.y + 6 || t > (s.y2 ?? s.y)) continue;
        const was = px + r > s.x1 && px - r < s.x2;
        const now = this.x + r > s.x1 && this.x - r < s.x2;
        if (!was && now && this.cd("bonk", 3.5)) {
          this.x = px;
          this.bonk(s);
          break;
        }
      }
    if (Math.hypot(this.vx, this.vy) > 180)
      o.knock(this.x, this.y - 34 * U, 30 * U, this.vx, this.vy);
  }

  private bonk(s: Surface | null): void {
    const o = this.env;
    this.vx *= -0.35;
    this.stun = 1;
    this.sqv = -5;
    o.fx("bonk", this.x + this.dir * 20 * this.U, this.y - 70 * this.U);
    o.event("bonk");
    if (s && s.win && !o.still()) o.shake(s, this.dir);
    if (this.surf) {
      this.go("dizzy", 1.4);
      this.stun = 0;
    }
  }

  /* ── animation ── */
  animate(dt: number): void {
    this.time += dt;
    const o = this.env;
    const st = this.state;
    const U = this.U;
    const sp = Math.abs(this.vx) / U;
    const toy = this.toyNow ?? { x: 0, y: 0, speed: 0, active: false };
    let pose = poseFor(st, sp, this.petPose);
    /* not enough sky above this window: lie down instead of sitting up */
    if ((o.low() && !this.meal) || (this.surf?.win && this.y < 84 * U)) {
      if (pose === "sit") pose = "loaf";
    }
    const T: PoseParams = { ...POSES[pose] };
    const t = this.time;
    const s1 = Math.sin(t * 2.1);
    const breathe = st === "sleep" ? 0.9 : 0.5;
    T.hr += s1 * breathe;
    T.cr += Math.sin(t * 2.1 + 0.5) * breathe * 0.7;
    if (st === "peek") {
      T.eye = 0.5;
      T.ny -= 3;
      T.hz = 0.12;
    }
    if (st === "wiggle") {
      T.hx += Math.sin(t * 26) * 3.2;
      T.hy += Math.sin(t * 13) * 1.5;
      T.t2 += Math.sin(t * 20) * 40;
    }
    if (st === "pet") {
      T.eye = 0;
      T.hz = Math.sin(t * 3) * 0.12 + 0.08;
      T.ny += Math.sin(t * 3) * 1.5;
      T.t2 += Math.sin(t * 4) * 30;
    }
    if (st === "dizzy") {
      T.hz = Math.sin(t * 9) * 0.28;
      T.ear = 0.8;
      T.pup = 0.1;
      T.eye = 0.7;
    }
    if (st === "groom") {
      T.ny += 9 + Math.sin(t * 11) * 1.6;
      T.nx += 5;
      T.hz = 0.25;
      T.eye = 0;
    }
    if (st === "bat") {
      T.cx += 4;
      T.cy += 5;
      T.nx += 9;
      T.ny += 12;
      T.pup = 1;
    }
    if (st === "eat") {
      T.ny += Math.sin(t * 15) * 2.2;
      T.hz += Math.sin(t * 7) * 0.05;
    }
    if (st === "angry" || st === "hiss") T.hy += Math.sin(t * 60) * 0.6;
    if (st === "air") {
      T.pitch =
        clamp(this.vy / 1500, -0.65, 0.6) * (Math.abs(this.vx) > 60 ? 1 : 0.25);
      if (this.vy > 200) {
        T.ny += 6;
        T.cy += 4;
      }
    }
    if (st === "held") {
      /* scruffed: ears back, eyes wide, tail tucked a little */
      T.ear = 0.7;
      T.eye = 1.05;
      T.pup = 0.9;
      T.t1 -= 20;
      T.t2 -= 30;
    }
    if ((st === "sit" || st === "loaf") && toy.active) {
      T.hz += clamp((toy.x - this.x) / 900, -0.2, 0.2) * this.dir;
      T.pup = 0.85;
      if (this.caught > 2) T.hz += 0.3;
    }
    if (st === "sit") T.t2 += Math.sin(t * 1.7) * (toy.active ? 26 : 10);
    if (st === "stalk" || st === "chase") T.t2 += Math.sin(t * 6) * 22;
    if (st === "walk") T.t2 += Math.sin(t * 2.6) * 18;
    /* P-DEC-01: hover → a curious look (head tilt, ears up, big pupils) */
    const wantCur = this.hover && !toy.active && CURIOUS_OK.has(st) ? 1 : 0;
    this.curious += (wantCur - this.curious) * Math.min(1, dt * 8);
    if (this.curious > 0.01) {
      const k = this.curious;
      T.hz += 0.24 * k;
      T.ear *= 1 - k;
      T.pup = lerp(T.pup, 1, k);
      if (st !== "pet") T.eye = Math.max(T.eye, lerp(T.eye, 1.05, k));
    }
    /* P-DEC-11: words learned, the breath, the shout, a sniff at the wall */
    if (this.charge > 0) {
      T.ear = Math.max(T.ear, 0.8 * this.charge);
      T.fluff = Math.max(T.fluff, this.charge);
    }
    if (this.inhale > 0) {
      const k = this.inhale;
      T.nx -= 4 * k;
      T.ny -= 5 * k;
      T.cy -= 2 * k;
      T.hz -= 0.22 * k;
      T.eye = lerp(T.eye, 0.25, k);
    }
    if (this.roar > 0) {
      const k = this.roar;
      T.nx += 7 * k;
      T.ny += 3 * k;
      T.hz += 0.08 * k;
      T.ear = Math.max(T.ear, k);
      T.t2 += 40 * k;
    }
    if (this.sniff > 0) {
      this.sniff = Math.max(0, this.sniff - dt);
      T.nx += 6;
      T.ny += 10 + Math.sin(t * 24) * 1.2;
      T.hz = 0.2;
      T.pup = 0.8;
    }
    /* P-DEC-14: sitting quietly, looking up at Casper's stars; a toy, a
       script or getting up ends it */
    if (this.stargaze > 0) {
      if (toy.active || this.script || st !== "sit") this.stargaze = 0;
      else {
        this.stargaze = Math.max(0, this.stargaze - dt);
        T.ny -= 3;
        T.hz -= 0.12;
        T.ear = 0;
        T.pup = Math.max(T.pup, 0.7);
      }
    }
    /* gait: cadence comes from ground speed, so planted paws do not slide */
    this.run += (clamp((sp - 85) / 110, 0, 1) - this.run) * Math.min(1, dt * 8);
    this.mv += ((this.surf && sp > 6 ? 1 : 0) - this.mv) * Math.min(1, dt * 12);
    this.stride = lerp(17, 46, this.run) * clamp(sp / 46, 0.6, 1.15);
    const duty = lerp(0.62, 0.42, this.run);
    this.duty = duty;
    this.cycle += (sp * dt * duty) / this.stride;
    if (this.mv > 0.05) {
      const c = this.cycle * Math.PI * 2;
      const f = this.run > 0.5 ? 1 : 2;
      T.hy += Math.sin(c * f) * lerp(1, 4, this.run) * this.mv;
      T.cy += Math.sin(c * f + 2) * lerp(1, 4.5, this.run) * this.mv;
      T.ny += Math.sin(c * f + 2.6) * lerp(1, 3, this.run) * this.mv;
      T.arch += Math.sin(c + 1) * 5 * this.run;
    }
    this.blink -= dt;
    if (this.blink < 0) this.blink = this.rand(2, 6);
    if (this.blink < 0.11 && T.eye > 0.3) T.eye = 0;
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    const soft = st === "sleep" || st === "loaf" || st === "stretch";
    for (let j = 0; j < n; j++) {
      stepPose(this.p, this.v, T, h, soft);
      stepSquash(this, h);
      stepTail(this.tail, this.tv, this.p, t, st === "sleep", this.vy / U, h);
    }
    this.flip += (this.dir - this.flip) * Math.min(1, dt * 15);
    this.air += ((this.surf ? 0 : 1) - this.air) * Math.min(1, dt * 16);
    this.paw +=
      ((st === "bat" || st === "groom" ? 1 : 0) - this.paw) *
      Math.min(1, dt * 14);
    const p = this.p;
    const hov = this.curious > 0.05 ? this.hover : null;
    const gz = this.stargaze > 0 ? this.gaze : null;
    const look = toy.active || st === "bat" || !!hov || !!gz;
    const target = hov ?? gz ?? toy;
    const hx = this.x + p.nx * U * this.dir;
    const hy = this.y + p.ny * U;
    const ddx = target.x - hx;
    const ddy = target.y - hy;
    const l = Math.hypot(ddx, ddy) || 1;
    const wx = look ? (ddx / l) * this.dir : 0.35 + Math.sin(t * 0.5) * 0.3;
    const wy = look ? ddy / l : 0.1;
    this.lx += (wx - this.lx) * Math.min(1, dt * 9);
    this.ly += (wy - this.ly) * Math.min(1, dt * 9);
    /* reading comes first: on the ground she passes behind open windows,
       only their top edge is hers */
    const tw = o.topWinTop();
    const above =
      st === "held" ||
      tw === null ||
      (this.surf ? !!this.surf.win : this.y < tw + 24);
    const z = above ? 1050 : 15;
    if (z !== this.zi) {
      this.zi = z;
      o.layer(z);
    }
    this.render();
    this.cv.style.transform = `translate3d(${Math.round(this.x - this.OX * this.px)}px,${Math.round(this.y - this.OY * this.px)}px,0)`;
  }

  foot(front: boolean, near: boolean): { x: number; y: number } {
    const p = this.p;
    const off = lerp(
      front ? (near ? 0.25 : 0.75) : near ? 0 : 0.5,
      front ? (near ? 0.5 : 0.6) : near ? 0 : 0.1,
      this.run,
    );
    const ph = (this.cycle + off) % 1;
    const d = this.duty || 0.6;
    let fx: number;
    let fy = 0;
    if (ph < d) fx = this.stride * (0.5 - ph / d);
    else {
      const u = (ph - d) / (1 - d);
      const e = u * u * (3 - 2 * u);
      fx = this.stride * (e - 0.5);
      fy = -Math.sin(Math.PI * u) * lerp(7, 12, this.run);
    }
    let x =
      (front ? p.ff : p.hf) + (near ? 1 : 5) * (front ? 1 : 0.8) + fx * this.mv;
    let y = fy * this.mv;
    const fall = clamp(this.vy / 900, -1, 1);
    const ax = front
      ? p.cx + lerp(22, 12, (fall + 1) / 2) + (near ? 0 : 5)
      : p.hx + lerp(-24, -4, (fall + 1) / 2) + (near ? 0 : 5);
    const ay = front
      ? p.cy + lerp(6, 27, (fall + 1) / 2)
      : p.hy + lerp(22, 27, (fall + 1) / 2);
    x = lerp(x, ax, this.air);
    y = lerp(y, ay, this.air);
    if (front && near && this.paw > 0.01) {
      const t = this.time;
      let qx: number;
      let qy: number;
      if (this.state === "groom") {
        qx = p.nx + 6;
        qy = p.ny + 11 + Math.sin(t * 11) * 2;
      } else {
        qx = p.cx + 25 + Math.sin(t * 17) * 7;
        qy = p.cy + 20 + Math.cos(t * 17) * 11;
      }
      x = lerp(x, qx, this.paw);
      y = lerp(y, qy, this.paw);
    }
    return { x, y };
  }

  render(): void {
    const c = this.c;
    const K = this.K;
    const p = this.p;
    const q = this.coat;
    const W = this.W;
    const H = this.H;
    const f = Math.abs(this.flip) < 0.14 ? 0.14 * this.dir : this.flip;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.setTransform(
      K * f * (1 + this.sq * 0.5),
      0,
      0,
      K * (1 - this.sq),
      this.OX,
      this.OY,
    );
    /* held by the scruff (P-DEC-01): she hangs from the chest, nose up, and
       swings; otherwise the prototype pivot (0, -34) */
    const held = this.state === "held";
    const pvx = held ? p.cx : 0;
    const pvy = held ? p.cy : -34;
    c.translate(pvx, pvy);
    const spin =
      this.spinT && this.state === "air"
        ? Math.PI * 2 * Math.min(1, this.t / this.spinT)
        : 0;
    /* the sway is in screen space; the x flip mirrors local angles */
    c.rotate(p.pitch - spin + (held ? -0.42 : 0) + this.sway * Math.sign(f));
    c.translate(-pvx, -pvy);
    c.lineCap = "round";
    c.lineJoin = "round";
    const line = (pts: readonly Pt[], w: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      pts.forEach((a, i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])));
      c.stroke();
    };
    const ell = (
      x: number,
      y: number,
      a: number,
      b: number,
      r: number,
      col: string,
    ) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), r || 0, 0, 7);
      c.fill();
    };
    const hide = p.tuck > 0.6;
    /* tail */
    const tail = () => {
      let x = p.hx + p.tx;
      let y = p.hy + p.ty;
      const pts: Array<[number, number]> = [
        [x + 4, y + 1],
        [x, y],
      ];
      for (let i = 0; i < TAIL_SEGMENTS; i++) {
        const a = this.tail[i] ?? 0;
        x += Math.cos(a) * 6;
        y += Math.sin(a) * 6;
        const g = this.surf ? -3.6 : 99;
        y = Math.min(y, g);
        pts.push([x, y]);
      }
      const fl = p.fluff * 6;
      line(pts, 9.6 + fl, q.line);
      line(pts, 7.2 + fl, q.base);
      c.lineCap = "butt";
      for (let i = 2; i < pts.length - 1; i += 2) {
        const a = pts[i];
        const b = pts[i + 1];
        if (a && b) line([mix(a, b, 0.1), mix(a, b, 0.75)], 7.4 + fl, q.stripe);
      }
      c.lineCap = "round";
      line(pts.slice(-2), 6.6 + fl, q.stripe);
    };
    const leg = (front: boolean, near: boolean) => {
      const F = this.foot(front, near);
      const o = near ? 0 : 3;
      const up = near ? q.base : q.far;
      const low = near ? q.white : q.farLow;
      if (front) {
        const A: Pt = [p.cx + 3 + o, p.cy + 5];
        const E: Pt = [F.x, F.y - 3];
        const J = ik(A, E, 17.5, 18, 1);
        line([mix(A, J, 0.55), J, E], 9.4, q.line);
        line([A, J, E], 7.2, low);
        line([A, J, mix(J, E, 0.12)], 8, near ? q.warm : up);
        if (near) {
          const m = mix(A, J, 0.75);
          line(
            [
              [m[0] - 3.4, m[1]],
              [m[0] + 3, m[1] + 1.2],
            ],
            1.7,
            q.stripe,
          );
          line(
            [
              [J[0] - 3, J[1] + 2.5],
              [J[0] + 3, J[1] + 3.4],
            ],
            1.7,
            q.stripe,
          );
        }
        ell(F.x + 1.8, F.y - 2.6, 5.9, 3.8, 0, q.line);
        ell(F.x + 1.8, F.y - 2.8, 4.8, 2.8, 0, low);
      } else {
        const A: Pt = [p.hx + 1 + o, p.hy + 3];
        const hk: Pt = [
          F.x + lerp(-5, -11, p.hock),
          F.y + lerp(-10, -3, p.hock),
        ];
        const J = ik(A, hk, 16, 16, -1);
        line([J, hk, [F.x, F.y - 3]], 8.6, q.line);
        line([J, hk, [F.x, F.y - 3]], 6.4, low);
        line([J, mix(J, hk, 0.7)], 7, up);
        ell(F.x + 1.8, F.y - 2.6, 5.9, 3.8, 0, q.line);
        ell(F.x + 1.8, F.y - 2.8, 4.8, 2.8, 0, low);
        const m = mix(A, J, 0.45);
        const r = Math.atan2(J[1] - A[1], J[0] - A[0]);
        const a = 12 + 3.5 * p.hock;
        const b = 9 + 5 * p.hock;
        if (near) {
          c.strokeStyle = p.hock > 0.5 ? q.lilac : q.stripe;
          c.lineWidth = 1.6;
          c.beginPath();
          c.ellipse(m[0], m[1], a + 0.8, b + 0.8, r, -1.3, 1.3);
          c.stroke();
        }
        ell(m[0], m[1], a, b, r, up);
        if (near) {
          c.save();
          c.beginPath();
          c.ellipse(m[0], m[1], a, b, r, 0, 7);
          c.clip();
          for (let i = -1; i < 3; i++) {
            const x = m[0] - 9 + i * 6.5;
            line(
              [
                [x - 4, m[1] - b],
                [x + 2, m[1] - 1],
                [x, m[1] + 5],
              ],
              2.4,
              q.stripe,
            );
          }
          c.restore();
        }
      }
    };
    const front = p.ty > 3 && !!this.surf;
    if (!front) tail();
    if (!hide) {
      leg(false, false);
      leg(true, false);
    }
    /* body: a tube along a bent spine */
    const A: Pt = [p.hx, p.hy];
    const C: Pt = [p.cx, p.cy];
    const M: Pt = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - p.arch * 1.6];
    const at = (t: number) => {
      const u = 1 - t;
      const x = u * u * A[0] + 2 * u * t * M[0] + t * t * C[0];
      const y = u * u * A[1] + 2 * u * t * M[1] + t * t * C[1];
      const tx = 2 * u * (M[0] - A[0]) + 2 * t * (C[0] - M[0]);
      const ty = 2 * u * (M[1] - A[1]) + 2 * t * (C[1] - M[1]);
      const l = Math.hypot(tx, ty) || 1;
      return {
        x,
        y,
        tx: tx / l,
        ty: ty / l,
        nx: ty / l,
        ny: -tx / l,
        r: lerp(p.hr, p.cr, t),
      };
    };
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 12; i++) {
      const a = at(i / 12);
      pts.push([a.x + a.nx * a.r, a.y + a.ny * a.r]);
    }
    const e = at(1);
    const ea = Math.atan2(e.ty, e.tx);
    for (let i = 1; i < 8; i++) {
      const a = ea - Math.PI / 2 + (i / 8) * Math.PI;
      pts.push([e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r]);
    }
    for (let i = 12; i >= 0; i--) {
      const a = at(i / 12);
      pts.push([a.x - a.nx * a.r * 1.02, a.y - a.ny * a.r * 1.02]);
    }
    const s0 = at(0);
    const sa = Math.atan2(s0.ty, s0.tx);
    for (let i = 1; i < 8; i++) {
      const a = sa + Math.PI / 2 + (i / 8) * Math.PI;
      pts.push([s0.x + Math.cos(a) * s0.r, s0.y + Math.sin(a) * s0.r]);
    }
    const body = new Path2D();
    pts.forEach((a, i) =>
      i ? body.lineTo(a[0], a[1]) : body.moveTo(a[0], a[1]),
    );
    body.closePath();
    const N: Pt = [p.nx, p.ny];
    const nd: Pt = [N[0] - C[0], N[1] - C[1]];
    const nl = Math.hypot(nd[0], nd[1]) || 1;
    /* front side of the neck */
    const fx = -nd[1] / nl;
    const fy = nd[0] / nl;
    c.strokeStyle = q.line;
    c.lineWidth = 2.4;
    c.stroke(body);
    line([C, N], 19, q.line);
    c.fillStyle = q.base;
    c.fill(body);
    c.save();
    c.clip(body);
    for (const t of [0.5, 0.68, 0.86]) {
      const a = at(t);
      line(
        [
          [a.x + a.nx * a.r, a.y + a.ny * a.r],
          [a.x - a.tx * 2, a.y],
        ],
        7,
        q.warm,
      );
    }
    line(
      [0.1, 0.35, 0.6, 0.8].map((t): Pt => {
        const a = at(t);
        return [a.x - a.nx * a.r, a.y - a.ny * a.r];
      }),
      5,
      q.shade,
    );
    [0.02, 0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.87].forEach((t, i) => {
      const a = at(t);
      const g = i % 2 ? 0.05 : 0.45;
      line(
        [
          [a.x + a.nx * a.r, a.y + a.ny * a.r],
          [a.x + a.nx * a.r * 0.35 - a.tx * 1.5, a.y + a.ny * a.r * 0.35],
          [a.x - a.nx * a.r * g - a.tx * 5, a.y - a.ny * a.r * g],
        ],
        2.7,
        q.stripe,
      );
    });
    c.restore();
    line([C, N], 16.6, q.base);
    line([mix(C, N, 0.15), mix(C, N, 0.5)], 12, q.warm);
    const bib: Pt[] = [
      [C[0] + fx * 4 + 1, C[1] + fy * 4 + 5],
      [C[0] + fx * 6.5 + nd[0] * 0.3, C[1] + fy * 6.5 + nd[1] * 0.3],
      [N[0] + fx * 4 - nd[0] * 0.15, N[1] + fy * 4 - nd[1] * 0.15],
    ];
    if (!hide || p.nx < 27) {
      line(bib, 9.5, q.white);
      line(
        bib.slice(0, 2).map((a): Pt => [a[0] - 5, a[1] + 4]),
        2.2,
        q.shade,
      );
    }
    if (!hide) {
      leg(false, true);
      leg(true, true);
    } else {
      ell(p.hx + 10, -5, 9, 5, 0, q.line);
      ell(p.hx + 10, -5.2, 7.8, 4, 0, q.white);
      ell(p.nx - 9, -4.2, 8, 4.4, 0, q.line);
      ell(p.nx - 9, -4.4, 6.8, 3.4, 0, q.white);
    }
    if (front) tail();
    /* collar and bell */
    const k = mix(C, N, 0.46);
    const ka: Pt = [k[0] - fx * 8, k[1] - fy * 8];
    const kb: Pt = [k[0] + fx * 8.6, k[1] + fy * 8.6 + 1];
    line([ka, kb], 4.8, q.line);
    line([ka, kb], 3, q.collar);
    if (!hide) {
      const sw =
        Math.sin(this.time * 9) * clamp(Math.abs(this.vx) / 300, 0, 1) * 2;
      ell(kb[0] + sw, kb[1] + 2.4, 3.6, 3.6, 0, q.line);
      ell(kb[0] + sw, kb[1] + 2.2, 2.5, 2.5, 0, q.bell);
    }
    /* head */
    c.save();
    c.translate(p.nx, p.ny);
    c.rotate(p.hz - p.pitch * 0.6);
    const L = this.lx * 2.9;
    const Y = this.ly * 1.9;
    const er = clamp(p.ear, 0, 1);
    for (const s of [-1, 1]) {
      const tip: Pt = [s * lerp(13, 25, er) + L * 0.3, lerp(-27, -13, er)];
      const a: Pt = [s * 15.5, -4];
      const b: Pt = [s * 3.5, -11.5];
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(tip[0], tip[1]);
      c.lineTo(b[0], b[1]);
      c.closePath();
      c.strokeStyle = q.line;
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = q.base;
      c.fill();
      c.beginPath();
      c.moveTo(s * 13, -7);
      c.lineTo(tip[0] * 0.97, tip[1] + 5);
      c.lineTo(s * 7, -11);
      c.closePath();
      c.fillStyle = q.inner;
      c.fill();
      line(
        [
          [s * 13, -8],
          [tip[0] * 0.98, tip[1] + 6],
        ],
        1.6,
        q.shade,
      );
    }
    ell(0, 0, 17.6, 14.6, 0, q.line);
    ell(0, 0, 16.4, 13.4, 0, q.base);
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 16.4, 13.4, 0, 0, 7);
    c.clip();
    for (const s of [-1, 1]) {
      ell(s * 9 + L * 0.5, 4, 6, 5, 0, q.warm);
      line(
        [
          [s * 3.6 + L * 0.6, -14],
          [s * 4.6 + L * 0.7, -7.6],
        ],
        2.2,
        q.stripe,
      );
      line(
        [
          [s * 8 + L * 0.6, -13],
          [s * 9 + L * 0.7, -7],
        ],
        2,
        q.stripe,
      );
      line(
        [
          [s * 17, 0],
          [s * 11.8 + L * 0.5, 2],
        ],
        1.8,
        q.stripe,
      );
      line(
        [
          [s * 17, 4.5],
          [s * 11.5 + L * 0.5, 5.5],
        ],
        1.8,
        q.stripe,
      );
    }
    c.fillStyle = q.white;
    c.beginPath();
    c.moveTo(L - 0.6, -13);
    c.lineTo(L + 0.6, -13);
    c.lineTo(L * 1.1 + 3.2, -1);
    c.quadraticCurveTo(L + 10, 4, L + 8.5, 9);
    c.quadraticCurveTo(L, 17, L - 8.5, 9);
    c.quadraticCurveTo(L - 10, 4, L * 1.1 - 3.2, -1);
    c.closePath();
    c.fill();
    ell(0, 15.6, 13, 4.6, 0, q.shade);
    c.restore();
    const angry = ANGRY.has(this.state);
    const eye = angry ? EYE.angry : HUNT.has(this.state) ? EYE.hunt : EYE.calm;
    const op = clamp(p.eye, 0, 1.1);
    for (const s of [-1, 1]) {
      const x = s * 7.4 + L;
      const y = -1.2 + Y * 0.8;
      if (op < 0.22) {
        c.strokeStyle = q.line;
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(x - 4.2, y);
        c.quadraticCurveTo(x, y + 4, x + 4.2, y);
        c.stroke();
      } else {
        ell(x, y, 5.3, 4.9 * op + 0.6, 0, q.line);
        ell(x, y, 4.2, 4.1 * op, 0, eye);
        const pr = lerp(1, 3, clamp(p.pup, 0, 1));
        ell(
          x + this.lx * 1.1,
          y + this.ly * 0.8,
          pr,
          Math.min(3.5, 3.9 * op),
          0,
          "#05090a",
        );
        c.fillStyle = "#fff";
        c.fillRect(x - 2.2 + this.lx, y - 2.8 * op, 1.6, 1.6);
        if (angry)
          line(
            [
              [x - s * 5, y - 2.2],
              [x + s * 5, y - 5.4],
            ],
            2.2,
            q.line,
          );
      }
    }
    c.fillStyle = q.nose;
    c.beginPath();
    c.moveTo(L * 1.25 - 2.4, 4 + Y);
    c.lineTo(L * 1.25 + 2.4, 4 + Y);
    c.lineTo(L * 1.25, 6.8 + Y);
    c.closePath();
    c.fill();
    const mx = L * 1.25;
    const my = 7 + Y;
    if (angry || this.state === "dizzy" || this.roar > 0.3) {
      ell(mx, my + 3, 3.4, 2.4, 0, q.line);
      ell(mx, my + 3.6, 2, 1.2, 0, q.nose);
    } else {
      c.strokeStyle = q.line;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(mx - 4, my + 1.6);
      c.quadraticCurveTo(mx - 1.6, my + 3.4, mx, my);
      c.quadraticCurveTo(mx + 1.6, my + 3.4, mx + 4, my + 1.6);
      c.stroke();
    }
    const tm = c.getTransform();
    const wh: Whisker[] = [];
    for (const s of [-1, 1])
      for (const [a, b] of [
        [4, 3],
        [7, 7],
      ] as const) {
        const u = tm.transformPoint({ x: s * 12 + L, y: a });
        const v = tm.transformPoint({
          x: s * (23 + L * s * 0.4),
          y: b + Math.sin(this.time * 5 + s) * 0.4,
        });
        wh.push([u.x, u.y, v.x, v.y]);
      }
    c.restore();
    /* snap to palette, then ink the outline */
    const im = c.getImageData(0, 0, W, H);
    const px = new Uint32Array(im.data.buffer);
    const ink = packRgba(hexToRgb(q.line));
    const rim = packRgba(hexToRgb(angry ? RIM.angry : RIM.calm));
    finishPixels(px, this.M, W, H, this.pal, ink, rim, wh);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.putImageData(im, 0, 0);
  }

  update(dt: number): void {
    if (this.state === "held") {
      this.animate(dt);
      return;
    }
    const n = dt > 0.02 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      this.think(dt / n);
      this.move(dt / n);
    }
    this.animate(dt);
  }
}
