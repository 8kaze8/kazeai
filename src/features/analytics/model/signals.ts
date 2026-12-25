/**
 * Turns signals the site already has (the bus, link clicks) into catalog
 * events. Attached only while consent is given.
 */
import { bus } from "@/features/os/model/bus";
import type { CatEventName } from "@/features/os/model/bus";
import { track, trackPlay } from "./client";
import { contactChannel, projectSlug } from "./links";

/** What a visitor does to Alba, not what she does by herself. */
const PLAYED: ReadonlySet<CatEventName> = new Set(["pet", "mrrow", "grab"]);

/** `projects`: page slug → the project's key, the same in every language. */
export function listen(projects: Readonly<Record<string, string>>) {
  const onClick = (e: MouseEvent) => {
    const a = e.target instanceof Element ? e.target.closest("a") : null;
    if (!a?.href) return;
    const channel = contactChannel(a.href);
    if (channel) return track("contact_clicked", { channel });
    const same = a.origin === location.origin;
    if (same && a.pathname === "/cv.pdf") {
      // on the CV page the CV is already open and counted
      if (!/\/cv\/?$/.test(location.pathname)) track("cv_opened", {});
      return;
    }
    // a link to a project's page, or one leading out of it
    const slug = projectSlug(same ? a.pathname : location.pathname);
    const project = slug ? projects[slug] : undefined;
    if (project) track("project_link_clicked", { project });
  };
  document.addEventListener("click", onClick, true);
  const off = [
    bus.on("rolled", () => trackPlay("dice")),
    bus.on("cat", ({ name }) => {
      if (PLAYED.has(name)) trackPlay("alba");
    }),
    bus.on("fed", () => trackPlay("alba")),
    bus.on("command", () => trackPlay("terminal")),
    bus.on("made", () => trackPlay("ad_forge")),
    bus.on("tour", () => trackPlay("tour")),
  ];
  return () => {
    document.removeEventListener("click", onClick, true);
    off.forEach((f) => f());
  };
}
