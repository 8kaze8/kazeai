"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { chipListSchema, factListSchema } from "@/content/common";
import { slugify } from "../../model/text";
import { TextField } from "../form/fields";
import { SchemaField } from "../form/SchemaFields";
import { Button } from "../primitives";

/** Slug input with a "from the title" helper. */
export function SlugField({
  from,
  max,
  hint,
}: {
  /** The field the slug is derived from (name, title). */
  from: string;
  max: number;
  hint?: string;
}) {
  const { setValue } = useFormContext();
  const source: unknown = useWatch({ name: from });
  return (
    <div className="flex items-end gap-2">
      <TextField
        name="slug"
        label="Slug"
        mono
        max={max}
        hint={hint ?? "The URL segment in this language. ASCII kebab-case."}
        className="flex-1"
      />
      <Button
        small
        className="mb-5"
        disabled={typeof source !== "string" || source.trim() === ""}
        onClick={() =>
          setValue(
            "slug",
            slugify(typeof source === "string" ? source : "", max),
            {
              shouldDirty: true,
              shouldValidate: true,
            },
          )
        }
      >
        From {from}
      </Button>
    </div>
  );
}

/** Optional SEO overrides (fall back to the title/summary when empty). */
export function SeoFields() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField
        name="seoTitle"
        label="SEO title (optional)"
        max={70}
        empty="null"
      />
      <TextField
        name="seoDescription"
        label="SEO description (optional)"
        max={200}
        multiline
        rows={2}
        empty="null"
      />
    </div>
  );
}

/** "What is real" style list: heading + rows of term/detail. */
export function FactsField({ name, label }: { name: string; label: string }) {
  return (
    <SchemaField
      schema={factListSchema.nullable()}
      name={name}
      label={label}
      depth={1}
    />
  );
}

/** "Built with" chips: heading + short strings. */
export function ChipsField({ name, label }: { name: string; label: string }) {
  return (
    <SchemaField
      schema={chipListSchema.nullable()}
      name={name}
      label={label}
      depth={1}
    />
  );
}
