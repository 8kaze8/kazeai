"use client";
/**
 * The Word Wall on the Roof (P-DEC-11). A real button: each press lights
 * the next carved word and shows what it means; the third makes Alba
 * shout (the curio arrives with the words). Afterwards it shouts again,
 * with a cooldown. It also registers the Roof's shout for the terminal's
 * `fusrodah` and lets Alba wander over for a sniff now and then.
 *
 * The shout's engines load on the first shout (`import()`), so the Roof
 * costs the first load only this component and the idle walk.
 */
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import type { Block } from "@/content/blocks";
import { fill } from "@/content/fill";
import { reducedMotion } from "@/engine/signals";
import { getAlba } from "@/features/alba/model/registry";
import { useGame } from "@/features/loot/model/game";
import { grantTrigger } from "@/features/loot/model/loot";
import { bus, type ShoutSource } from "@/features/os/model/bus";
import { getShellBridge } from "@/features/os/model/shell-bridge";
import { useShell } from "@/features/os/ui/shell-context";
import { createWallLife, type WallLife } from "../engine/life";
import type { Shout } from "../engine/shout";
import { lastShoutAt, noteShout, setRoofShout } from "../model/registry";
import { chargeFor, cooldownLeft, pressWall, wallName } from "../model/wall";
import { WallArt } from "./WallArt";

/** How long the cooldown line replaces the hint, ms. */
const NOTE_MS = 3200;

export function WordWall({ copy }: { copy: Block<"roof.wall"> }) {
  const { catalog } = useShell();
  const words = useGame((s) => s.words);
  const [note, setNote] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const hintId = useId();
  const artRef = useRef<SVGSVGElement>(null);
  const shout = useRef<Shout | "loading" | null>(null);
  const life = useRef<WallLife | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** The wall's middle (page px) while the Roof is in view, else null. */
  const wallX = () => {
    const art = artRef.current;
    if (!art || getShellBridge()?.floor() !== 0) return null;
    const r = art.getBoundingClientRect();
    return r.width ? r.left + r.width / 2 : null;
  };

  const grant = () => {
    grantTrigger(bus, "shout", catalog);
  };

  const start = (source: ShoutSource): boolean => {
    if (shout.current) return false;
    const x = wallX();
    const art = artRef.current;
    if (x === null || !art) return false;
    const r = art.getBoundingClientRect();
    // she faces the Roof's sign and blows it away (left of her on wide
    // screens, above her on phones); she stands right of the wall's
    // middle, away from the carved words on its left
    const floor = art.closest<HTMLElement>(".floor");
    const targets = floor
      ? [...floor.querySelectorAll<HTMLElement>(".sign :is(h1, h2, p, .btn)")]
      : [];
    const sign = targets[0]?.closest(".sign")?.getBoundingClientRect();
    const dir = sign
      ? sign.left + sign.width / 2 < x
        ? -1
        : 1
      : x < innerWidth / 2
        ? 1
        : -1;
    const host = art.closest<HTMLElement>(".os") ?? document.body;
    noteShout(performance.now());
    shout.current = "loading";
    void import("../engine/shout").then(
      ({ performShout }) => {
        if (shout.current !== "loading") return;
        const s = performShout({
          bus,
          source,
          host,
          stage: getAlba(),
          spot: { x: x + r.width * 0.25, dir },
          origin: { x, y: r.top },
          aim: floor && targets.length ? { targets, stage: floor } : null,
          text: copy.shout,
          still: reducedMotion.get(),
          onShout: grant,
        });
        shout.current = s;
        void s.done.then(() => {
          if (shout.current === s) shout.current = null;
        });
      },
      () => {
        // the chunk did not load (offline): no show, but the words count
        if (shout.current === "loading") shout.current = null;
        grant();
      },
    );
    return true;
  };

  const say = (text: string) => {
    setNote(text);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), NOTE_MS);
  };

  const press = () => {
    const game = useGame.getState();
    const busy = shout.current !== null;
    const r = busy
      ? { kind: "cooldown" as const }
      : pressWall(game.words, lastShoutAt(), performance.now());
    if (r.kind === "cooldown") {
      say(copy.cooldown);
      return;
    }
    if (r.kind === "learn" || r.first) {
      const n = game.learnWord();
      const w = copy.words[n - 1];
      if (w) setSaid(fill(copy.learned, { word: w.word, meaning: w.meaning }));
      life.current?.charge(chargeFor(n));
    }
    if (r.kind === "shout" && !start("wall") && r.first) grant();
  };

  /* the idle visits, and the Roof's shout for the terminal */
  const roofShout = useEffectEvent((source: ShoutSource) => {
    if (cooldownLeft(lastShoutAt(), performance.now()) > 0) return false;
    return start(source);
  });
  useEffect(() => {
    const l = createWallLife({
      stage: getAlba,
      wallX,
      busy: () => shout.current !== null,
    });
    life.current = l;
    setRoofShout((source) => roofShout(source));
    return () => {
      setRoofShout(null);
      l.destroy();
      life.current = null;
      const s = shout.current;
      shout.current = null;
      if (s && s !== "loading") s.destroy();
      if (noteTimer.current) clearTimeout(noteTimer.current);
    };
  }, []);

  const name = wallName(words, copy);
  const learned = copy.words.slice(0, words);
  return (
    <div className="wordwall" data-quiet="">
      <button
        type="button"
        className="ww-btn"
        aria-label={name}
        aria-describedby={hintId}
        onClick={press}
      >
        <WallArt lit={words} ref={artRef} />
        <span className="ww-side" aria-hidden="true">
          {learned.map((w) => (
            <span key={w.word} className="ww-word">
              <b>{w.word}</b> {w.meaning}
            </span>
          ))}
          <span className="ww-cap">{name}</span>
        </span>
      </button>
      <p id={hintId} className="ww-hint" role="status">
        {note ?? copy.hint}
      </p>
      <p className="sr" role="status">
        {said}
      </p>
    </div>
  );
}
