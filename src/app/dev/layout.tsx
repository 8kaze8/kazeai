import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "@/features/os/ui/fonts";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/sky.css";
import "@/styles/dice.css";
import "@/styles/alba.css";
import "@/styles/mordor.css";
import { devHarnessOnly } from "./guard";

export const metadata: Metadata = {
  title: "Engine harness",
  robots: { index: false, follow: false },
};

/**
 * DEV-ONLY root layout for engine harnesses. A production build serves 404
 * here unless it was built with ENABLE_DEV_HARNESS=1.
 */
export default function DevLayout({ children }: { children: ReactNode }) {
  devHarnessOnly();
  return (
    <html lang="en" className={fontVariables}>
      <body data-scene="1" className="laser">
        {children}
      </body>
    </html>
  );
}
