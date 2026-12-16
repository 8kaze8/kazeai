"use client";
/**
 * A tag in a post (P-POST-03): goes to the Lab with the pile filtered by
 * that tag, category cleared.
 */
import { Link } from "@/i18n/link";
import { labFilter } from "../model/labFilter";

export function LabTagLink({ tag }: { tag: string }) {
  return (
    <Link href="/research" onClick={() => labFilter.set({ cat: "", tag })}>
      {tag}
    </Link>
  );
}
