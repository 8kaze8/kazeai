"use client";
/**
 * The sealed folder (content.js `V.friend`, P-DOOR-01…04): speak the
 * password (or just push the door), then three files. Opening it grants
 * Alba's Trust; the door stays open (persisted, P-DEC-03).
 */
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/link";
import { bus } from "@/features/os/model/bus";
import { useShell } from "@/features/os/ui/shell-context";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { grantTrigger } from "@/features/loot/model/loot";
import { useGame } from "@/features/loot/model/game";
import { acceptsPassword } from "../../model/door";
import { isAppId } from "../../model/views";
import { useWindowsApi } from "../context";

const FILE_ICONS: Record<string, string> = {
  road: "watch",
  "404": "folder",
  alba: "about",
};

export function FriendDoor() {
  const { copy, catalog } = useShell();
  const c = copy.friend;
  const wm = useWindowsApi();
  const door = useGame((s) => s.door);
  const [err, setErr] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const inside = useRef<HTMLHeadingElement>(null);
  const focusInside = useRef(false);
  const id = useId();

  const open = () => {
    focusInside.current = true;
    useGame.getState().openDoor();
  };
  const speak = () => {
    if (acceptsPassword(input.current?.value ?? "", c.passwords)) open();
    else {
      setErr(true);
      input.current?.focus();
    }
  };
  // An open door always means Alba's Trust (prototype `friend.mount`): it
  // may have been opened elsewhere (`speak friend`) or before a reset.
  useEffect(() => {
    if (door) grantTrigger(bus, "friend", catalog);
  }, [door, catalog]);
  useEffect(() => {
    if (door && focusInside.current) {
      focusInside.current = false;
      inside.current?.focus();
    }
  }, [door]);

  if (!door) {
    return (
      <div>
        <h2 tabIndex={-1}>{c.heading}</h2>
        <p className="lead">{c.lead}</p>
        <div className="field">
          <label htmlFor={`${id}-pw`}>{c.passwordLabel}</label>
          <input
            ref={input}
            id={`${id}-pw`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onKeyDown={(e) => {
              if (e.key === "Enter") speak();
            }}
          />
          <p className="err" hidden={!err}>
            {c.error}
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn main" onClick={speak}>
            {c.speak}
          </button>
          <button type="button" className="btn" onClick={open}>
            {c.push}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <h2 tabIndex={-1} ref={inside}>
        {c.inside.heading}
      </h2>
      <p className="lead">{c.inside.lead}</p>
      <ul className="qlist">
        {c.inside.files.map((f) => {
          const body = (
            <>
              <PixelIcon name={FILE_ICONS[f.target] ?? "folder"} />
              <span>
                <b>{f.name}</b>
                <small>{f.note}</small>
              </span>
            </>
          );
          const target = f.target;
          return (
            <li key={f.target}>
              {isAppId(target) ? (
                <button
                  type="button"
                  onClick={(e) => wm.openApp(target, e.currentTarget)}
                >
                  {body}
                </button>
              ) : (
                // "a page that is not here": a real URL that 404s.
                <Link href="/404">{body}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
