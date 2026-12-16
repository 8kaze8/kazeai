"use client";
/**
 * Social Media Agent: "Text it" (quests2.js `V.social`, P-QS-02/03/04). A toy
 * Telegram chat with a content crew: one command at a time, a "typing…"
 * bubble, then the agent's reply. `/image` draws a fresh 1:1 toy ad.
 */
import { useEffect, useRef, useState } from "react";
import type { DemoContent } from "@/content/demo";
import {
  adSpec,
  adTexts,
  drawAd,
  loadAdFont,
  type AdSpec,
  type AdVocab,
} from "@/features/ad-forge/engine/ad";
import { useShell } from "@/features/os/ui/shell-context";
import type { DemoProps } from "../registry";
import { useDemoScope, wait } from "../shared";
import {
  COMMANDS,
  CREW_START,
  keepLast,
  reply,
  type Command,
  type CrewState,
} from "./model";

type Content = DemoContent<"social">;

interface Msg {
  id: number;
  me?: boolean;
  typing?: boolean;
  text?: string;
  image?: AdSpec;
}

export function SocialDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "social") return null;
  return <Social content={demo.content} />;
}

/** A generated post image, drawn once for its spec. */
function AdBubble({
  spec,
  vocab,
  label,
}: {
  spec: AdSpec;
  vocab: AdVocab;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    void loadAdFont(adTexts(vocab)).then(() => {
      const c = ref.current;
      if (live && c) drawAd(c, spec, "1:1", 2, vocab);
    });
    return () => {
      live = false;
    };
  }, [spec, vocab]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      style={{
        width: 200,
        maxWidth: "100%",
        height: "auto",
        display: "block",
        imageRendering: "pixelated",
      }}
    />
  );
}

function Social({ content }: { content: Content }) {
  const vocab = useShell().copy.adforge;
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    { id: 0, text: content.opener },
  ]);
  const crew = useRef<CrewState>(CREW_START);
  const ids = useRef(1);
  const busyRef = useRef(false);
  const scope = useDemoScope(() => {
    busyRef.current = false;
    setMsgs((m) => m.filter((x) => !x.typing));
  });

  const send = async (cmd: Command) => {
    const s = scope.current;
    if (!s || busyRef.current) return;
    busyRef.current = true;
    const cmdMsg: Msg = {
      id: ids.current++,
      me: true,
      text: content.commands[cmd],
    };
    const typing: Msg = {
      id: ids.current++,
      typing: true,
      text: content.typing,
    };
    setMsgs((m) => keepLast(m, cmdMsg, typing));
    if (!(await wait(s, 650))) return;
    const r = reply(content, crew.current, cmd);
    crew.current = r.state;
    const msg: Msg =
      r.reply.kind === "image"
        ? { id: ids.current++, image: adSpec({ hook: "secret" }) }
        : { id: ids.current++, text: r.reply.text };
    setMsgs((m) =>
      keepLast(
        m.filter((x) => x.id !== typing.id),
        msg,
      ),
    );
    busyRef.current = false;
  };

  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <div className="chat" style={{ minHeight: 320 }}>
        <h3 className="ct">{content.chatTitle}</h3>
        <div className="log od-stack" aria-live="polite">
          {msgs.map((m) =>
            m.image ? (
              <div key={m.id} className="bub">
                <AdBubble
                  spec={m.image}
                  vocab={vocab}
                  label={content.imageLabel}
                />
              </div>
            ) : (
              <p key={m.id} className={m.me ? "bub me" : "bub"}>
                {m.text}
              </p>
            ),
          )}
        </div>
      </div>
      <div className="opt" style={{ marginTop: 12 }}>
        {COMMANDS.map((c) => (
          <button
            key={c}
            type="button"
            data-c={content.commands[c]}
            onClick={() => void send(c)}
          >
            {content.commands[c]}
          </button>
        ))}
      </div>
      <p className="meta" style={{ marginTop: 12 }}>
        {content.caption}
      </p>
    </>
  );
}
