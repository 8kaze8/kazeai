import type { Metadata } from "next";
import { devHarnessOnly } from "../guard";
import { EnginesLab } from "./EnginesLab";
import "./harness.css";

export const metadata: Metadata = { title: "Engines" };

/** Sky + moon D20 + Alba (bowl, toys) + Mordor bar, side by side with
 *  controls, to compare against docs/v2/prototype/v2-b-wild.html. */
export default function EnginesPage() {
  devHarnessOnly();
  return <EnginesLab />;
}
