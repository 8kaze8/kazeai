"use client";
/**
 * The floors' own content: the Roof sign, the Desk hero (falling-letter
 * motto, who, role, toys, status line) and the Dungeon's rooms
 * (v2-b-wild.html). The Research Lab's list is rendered on the server and
 * passed in by the layout.
 */
import type { ReactNode } from "react";
import { Link, localize, useLocale, usePathname } from "@/i18n/link";
import type { Block } from "@/content/blocks";
import { getAlba } from "@/features/alba/model/registry";
import { Constellation } from "@/features/casper/ui/Constellation";
import { WordWall } from "@/features/shout/ui/WordWall";
import type { ToyMode } from "../model/bus";
import type { Room, ShellCopy } from "../model/copy";
import { normalizePath } from "../model/routes";
import { PrefsLink } from "@/features/analytics/ui/ConsentProvider";
import { PixelIcon } from "./PixelIcon";

/** An h1 on its own route, an h2 everywhere else (one h1 per page). */
export function RouteHeading({
  route,
  className,
  children,
  ...rest
}: {
  route: string;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
}) {
  const Tag = normalizePath(usePathname()) === route ? "h1" : "h2";
  return (
    <Tag className={className} {...rest}>
      {children}
    </Tag>
  );
}

export function Roof({
  copy,
  wall,
  casper,
  onThrow,
  onProject,
}: {
  copy: Block<"roof.sign">;
  wall: Block<"roof.wall">;
  casper: Block<"roof.casper">;
  onThrow: () => void;
  onProject: (el: Element) => void;
}) {
  return (
    <>
      <div className="sign">
        <h2>{copy.heading}</h2>
        <p className="lead" style={{ marginBottom: 20 }}>
          {copy.lead}
        </p>
        <div className="row">
          <button type="button" className="btn main" onClick={onThrow}>
            {copy.throw}
          </button>
          <button
            type="button"
            className="btn"
            onClick={(e) => onProject(e.currentTarget)}
          >
            {copy.project}
          </button>
        </div>
      </div>
      <Constellation copy={casper} />
      <div className="roof" />
      <WordWall copy={wall} />
    </>
  );
}

const TOYS: readonly ToyMode[] = ["laser", "yarn", "nap"];

export function Desk({
  copy,
  toy,
  onToy,
  heroRef,
  line1Ref,
  say,
  playing,
  onPlay,
}: {
  copy: ShellCopy;
  toy: ToyMode;
  onToy: (m: ToyMode) => void;
  heroRef: React.RefObject<HTMLDivElement | null>;
  line1Ref: React.RefObject<HTMLSpanElement | null>;
  say: string;
  /** Phones: Alba's toys are out (a tap on her, or the button below). */
  playing: boolean;
  onPlay: () => void;
}) {
  const { profile, chrome } = copy;
  const locale = useLocale();
  return (
    <>
      <div className="hero" ref={heroRef}>
        <RouteHeading route="/" className="motto" aria-label={profile.motto}>
          {profile.mottoLines.map((l, i) => (
            <span
              key={`${i}-${l}`}
              className="line"
              aria-hidden="true"
              ref={i === 0 ? line1Ref : undefined}
            >
              {[...l].map((c, j) =>
                c === " " ? (
                  " "
                ) : (
                  <span
                    key={j}
                    className="word"
                    onClick={(e) =>
                      getAlba()?.kick(
                        e.currentTarget,
                        (Math.random() - 0.5) * 600,
                        700,
                      )
                    }
                  >
                    {c}
                  </span>
                ),
              )}
            </span>
          ))}
        </RouteHeading>
        <p className="who">
          {profile.name}
          {/* A plain link: /start is outside the desktop, so a client
              navigation would keep the whole shell alive behind it. */}
          <a className="start-link" href={localize(locale, "/start")}>
            {copy.startLabel} →
          </a>
        </p>
        <p className="role">
          <span className="lg">{profile.intro}</span>
          <span className="smx">{copy.ui.phone.intro}</span>
        </p>
        {/* Phones: what a tap on Alba does, for a keyboard and a screen
            reader. Seen when focused. */}
        <button
          type="button"
          className="alba-toys btn"
          aria-expanded={playing}
          aria-controls="alba-toys"
          onClick={onPlay}
        >
          {copy.ui.phone.albaToys}
        </button>
        <div
          id="alba-toys"
          className="toys seg"
          data-out={playing || undefined}
          data-quiet=""
          role="group"
          aria-label={chrome.toys.label}
        >
          {TOYS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={toy === m}
              onClick={() => onToy(m)}
            >
              <PixelIcon name={m} />
              {chrome.toys[m]}
            </button>
          ))}
        </div>
        <PrefsLink />
      </div>
      <p className="side" role="status">
        {say === copy.status.initial ? (
          <>
            <span className="lg">{say}</span>
            <span className="smx">{copy.ui.phone.tapAlba}</span>
          </>
        ) : (
          say
        )}
      </p>
    </>
  );
}

const SPAN: Record<number, string> = { 7: "s7", 5: "s5", 4: "s4", 3: "s3" };

export function Dungeon({
  rooms,
  lit,
  heading,
  onDoor,
}: {
  rooms: readonly Room[];
  lit: ReadonlySet<string>;
  heading: string;
  onDoor: (el: Element) => void;
}) {
  return (
    <div className="scroll">
      <RouteHeading route="/quests" className="sr">
        {heading}
      </RouteHeading>
      <div className="map">
        {rooms.map((r) => (
          <article
            key={r.key}
            className={`room ${SPAN[r.span] ?? "s3"}${lit.has(r.key) ? " lit" : ""}`}
            data-room={r.key}
          >
            {r.href ? (
              <Link className="enter" href={r.href}>
                {r.name}
              </Link>
            ) : (
              <button
                type="button"
                className="enter"
                onClick={(e) => onDoor(e.currentTarget)}
              >
                {r.name}
              </button>
            )}
            <p>{r.summary}</p>
            <p className="num">{r.metric}</p>
            <span className="torch" />
            <PixelIcon name={r.icon} className="art" />
          </article>
        ))}
      </div>
      <PrefsLink />
    </div>
  );
}
