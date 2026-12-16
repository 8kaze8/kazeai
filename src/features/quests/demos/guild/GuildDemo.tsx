"use client";
/**
 * The Guild Hall: two toys for the n8n work around the ads. A leave request
 * the visitor approves as manager and HR, and job applications screened by
 * (illustrative) rules at the real filtered share.
 */
import { useState } from "react";
import type { DemoContent } from "@/content/demo";
import { useLocale } from "@/i18n/link";
import type { DemoProps } from "../registry";
import { Applications } from "./Applications";
import { Leave } from "./Leave";

type Content = DemoContent<"guild">;
type Tab = keyof Content["tabs"];

export function GuildDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "guild") return null;
  return <Guild content={demo.content} />;
}

function Guild({ content }: { content: Content }) {
  const locale = useLocale();
  const [tab, setTab] = useState<Tab>("leave");
  const tabs: Tab[] = ["leave", "apps"];
  return (
    <>
      <div className="opt">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            aria-controls={`guild-${t}`}
            onClick={() => setTab(t)}
          >
            {content.tabs[t]}
          </button>
        ))}
      </div>
      {/* both stay mounted so a half-finished run survives a switch */}
      <section id="guild-leave" hidden={tab !== "leave"}>
        <Leave c={content.leave} locale={locale} />
      </section>
      <section id="guild-apps" hidden={tab !== "apps"}>
        <Applications c={content.apps} locale={locale} />
      </section>
    </>
  );
}
