"use client";
/**
 * The Loot window (play.js `KOS.views.inventory`, P-LOOT-06…09): how many
 * of the 18 are found, then the Results and Curios shelves. Every card does
 * something. Live: it follows the game store. Ends with "Reset progress"
 * (P-DEC-03).
 */
import { useState } from "react";
import { fill } from "@/content/fill";
import { Link } from "@/i18n/link";
import { useGame } from "@/features/loot/model/game";
import { feedAlba } from "@/features/alba/model/registry";
import { throwDie } from "@/features/dice/model/dice";
import { useShell } from "@/features/os/ui/shell-context";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import type { LootCard } from "@/features/os/model/copy";
import { useWindowsApi } from "@/features/windows/ui/context";
import type { AppId } from "@/features/windows/model/views";

const APP_FOR: Partial<Record<LootCard["trigger"], AppId>> = {
  friend: "friend",
  made: "adforge",
  hacker: "terminal",
  rootbadge: "terminal",
  love: "terminal",
};

export function Inventory() {
  const { copy, loot, resetProgress, go } = useShell();
  const c = copy.loot;
  const got = useGame((s) => s.loot);
  const wm = useWindowsApi();
  const owned = new Set(got);
  const found = loot.filter((l) => owned.has(l.key)).length;
  // A quest with several results numbers its unfound cards (B-16).
  const siblings = (l: LootCard) =>
    loot.filter(
      (x) => x.kind === "result" && x.questName && x.questName === l.questName,
    );

  const resultNote = (l: LootCard) => {
    const all = siblings(l);
    if (all.length < 2) return c.unfoundResult;
    return fill(copy.ui.resultOf, {
      i: all.indexOf(l) + 1,
      n: all.length,
    });
  };

  const card = (l: LootCard) => {
    const on = owned.has(l.key);
    const title = on
      ? l.name
      : l.kind === "curio"
        ? (l.how ?? l.name)
        : (l.questName ?? c.unfoundDoor);
    const note = on
      ? fill(c.found, { tier: c.tiers[l.tier], value: l.value })
      : l.kind === "curio"
        ? c.unfoundCurio
        : resultNote(l);
    const body = (
      <>
        <PixelIcon name={l.icon} />
        <b>{title}</b>
        <small>{note}</small>
      </>
    );
    const cls = on ? "got" : undefined;
    const app = APP_FOR[l.trigger];
    let action;
    if (l.questHref) {
      action = (
        <Link className={cls} href={l.questHref}>
          {body}
        </Link>
      );
    } else if (l.trigger === "scholar") {
      action = (
        <Link className={cls} href="/research">
          {body}
        </Link>
      );
    } else {
      const act = (el: Element) => {
        if (app) wm.openApp(app, el);
        else if (l.trigger === "fed") feedAlba();
        // the Word Wall and Casper's stars are on the Roof (P-DEC-11, 14)
        else if (l.trigger === "shout" || l.trigger === "casper") go(0);
        else void throwDie();
      };
      action = (
        <button
          type="button"
          className={cls}
          onClick={(e) => act(e.currentTarget)}
        >
          {body}
        </button>
      );
    }
    return <li key={l.key}>{action}</li>;
  };

  return (
    <>
      <h1 tabIndex={-1}>{c.title}</h1>
      <p className="lead">{fill(c.lead, { found, total: loot.length })}</p>
      <h2 className="h3">{c.results}</h2>
      <ul className="bagx">
        {loot.filter((l) => l.kind === "result").map(card)}
      </ul>
      <h2 className="h3">{c.curios}</h2>
      <ul className="bagx">
        {loot.filter((l) => l.kind === "curio").map(card)}
      </ul>
      <ResetProgress onReset={resetProgress} />
    </>
  );
}

function ResetProgress({ onReset }: { onReset: () => void }) {
  const { copy } = useShell();
  const r = copy.ui.reset;
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <section className="reset" aria-labelledby="reset-h">
      <h2 className="h3" id="reset-h">
        {r.heading}
      </h2>
      <p>{r.lead}</p>
      <div className="row">
        {ask ? (
          <>
            <button
              type="button"
              className="btn bad"
              onClick={() => {
                onReset();
                setAsk(false);
                setDone(true);
              }}
            >
              {r.confirm}
            </button>
            <button type="button" className="btn" onClick={() => setAsk(false)}>
              {r.cancel}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setDone(false);
              setAsk(true);
            }}
          >
            {r.button}
          </button>
        )}
      </div>
      <p role="status">{done ? r.done : ""}</p>
    </section>
  );
}
