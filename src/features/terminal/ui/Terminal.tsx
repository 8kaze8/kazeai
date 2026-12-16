"use client";
/**
 * The terminal app tab (P6). Loaded only when its tab first opens: it
 * fetches its copy (`/api/terminal/<locale>`, cached for the visit) and
 * mounts the framework-free engine with the shell's controls.
 */
import "@/styles/terminal.css";
import { useEffect, useState } from "react";
import type { Engine as EngineT } from "@/engine/lifecycle";
import { reducedMotion, touchOnly, viewport } from "@/engine/signals";
import { getAlba, feedAlba } from "@/features/alba/model/registry";
import { party } from "@/features/dice/engine/party";
import { throwDie } from "@/features/dice/model/dice";
import { noteFor } from "@/features/dice/model/rolls";
import { useGame } from "@/features/loot/model/game";
import { grantTrigger } from "@/features/loot/model/loot";
import { requestRoofShout } from "@/features/shout/model/registry";
import { bus } from "@/features/os/model/bus";
import { getShellBridge } from "@/features/os/model/shell-bridge";
import { useEngine } from "@/features/os/ui/hooks";
import { useShell, type ShellApi } from "@/features/os/ui/shell-context";
import { isAppId } from "@/features/windows/model/views";
import { useLocale } from "@/i18n/link";
import { createTerminal } from "../engine/terminal";
import type { TerminalDeps } from "../engine/types";
import { isTerminalData, type TerminalData } from "../model/data";

const cache = new Map<string, Promise<TerminalData>>();

/** The terminal's copy for a locale, fetched once per visit. */
export function loadTerminalData(locale: string): Promise<TerminalData> {
  let p = cache.get(locale);
  if (!p) {
    p = fetch(`/api/terminal/${locale}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        if (!isTerminalData(d)) throw new Error("terminal copy unavailable");
        return d;
      });
    p.catch(() => cache.delete(locale));
    cache.set(locale, p);
  }
  return p;
}

/** Views with a route of their own (`open cv`, links in the output). */
const ROUTES = new Set(["about", "cv", "contact", "inventory", "archives"]);

function deps(
  data: TerminalData,
  locale: string,
  shell: ShellApi,
): TerminalDeps {
  const has = (key: string) => useGame.getState().has(key);
  const focusFirst = (sel: string) =>
    setTimeout(
      () =>
        document
          .querySelector<HTMLElement>(sel)
          ?.focus({ preventScroll: true }),
      60,
    );
  return {
    data,
    locale,
    bus,
    small: () => viewport.get().small,
    touch: () => touchOnly.get(),
    still: () => reducedMotion.get(),
    coat: () => useGame.getState().coat,
    found: (t) => shell.catalog.some((l) => l.quest === t && has(l.id)),
    grant: (t) => {
      grantTrigger(bus, t, shell.catalog);
    },
    loot: () => ({
      total: shell.loot.length,
      found: shell.loot
        .filter((l) => has(l.key))
        .map((l) => ({ name: l.name, value: l.value })),
    }),
    diceNote: (n) => noteFor(n, shell.copy.dice.notes),
    doorWords: shell.copy.friend.passwords,
    openDoor: () => {
      useGame.getState().openDoor();
      grantTrigger(bus, "friend", shell.catalog);
    },
    throwDie: (f) => throwDie(f),
    feed: () => feedAlba(),
    pet: () => {
      getAlba()?.pet();
    },
    party: () => {
      party();
    },
    open: (id) => {
      const b = getShellBridge();
      if (!b) return;
      if (id.startsWith("/")) return b.openRoute(id);
      const q = data.quests.find((x) => x.id === id);
      if (q) return b.openRoute(q.href);
      if (isAppId(id)) return b.openApp(id);
      if (ROUTES.has(id)) return b.openRoute(`/${id}`);
      if (id === "quests" || id === "lab") {
        // os.js route hooks: close the window, take the lift, focus the
        // first room / post.
        b.closeWindow();
        b.go(id === "quests" ? 2 : 3);
        focusFirst(
          id === "quests" ? ".f2 .room .enter" : ".f3 .pile a, .f3 .none .btn",
        );
      }
    },
    close: () => getShellBridge()?.closeWindow(),
    wake: () => getShellBridge()?.world()?.wakeAll(),
    calm: () => getShellBridge()?.world()?.calmDown(),
    setToy: (m) => getShellBridge()?.setToy(m),
    shout: () => {
      useGame.getState().learnAll();
      requestRoofShout("terminal");
      grantTrigger(bus, "shout", shell.catalog);
    },
    toyName: (m) => shell.copy.chrome.toys[m].toLocaleLowerCase(locale),
    wideHost: () => document.body,
  };
}

function Engine({ data }: { data: TerminalData }) {
  const shell = useShell();
  const locale = useLocale();
  const { hostRef } = useEngine<HTMLDivElement, TerminalDeps, EngineT>(
    createTerminal,
    deps(data, locale, shell),
    [data],
  );
  return <div ref={hostRef} className="term" />;
}

export function Terminal() {
  const locale = useLocale();
  const [data, setData] = useState<TerminalData | null>(null);
  useEffect(() => {
    let on = true;
    loadTerminalData(locale).then(
      (d) => {
        if (on) setData(d);
      },
      () => {},
    );
    return () => {
      on = false;
    };
  }, [locale]);
  return data ? (
    <Engine data={data} />
  ) : (
    <div className="term" aria-busy="true" />
  );
}
