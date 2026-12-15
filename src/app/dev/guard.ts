import { notFound } from "next/navigation";

/**
 * Dev harnesses exist in `next dev`, and in a production build only when it
 * was built with ENABLE_DEV_HARNESS=1. Called by the layout AND each page:
 * segments render in parallel, so a layout-only check would still put the
 * page's client chunks in the 404 payload.
 */
export function devHarnessOnly(): void {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ENABLE_DEV_HARNESS !== "1"
  )
    notFound();
}
