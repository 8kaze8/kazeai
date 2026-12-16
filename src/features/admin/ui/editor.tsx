"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  FormProvider,
  useFormContext,
  useFormState,
  useWatch,
  type FieldValues,
} from "react-hook-form";
import type { z } from "zod";
import type { ContentLocale } from "@/content/common";
import {
  DEFAULT_CONTENT_LOCALE,
  LOCALE_LABELS,
  LOCALES,
  publishState,
} from "../model/entities";
import type { ActionResult } from "../model/result";
import { ConfirmButton } from "./ConfirmButton";
import { DateTimeField, ErrorSummary } from "./form/fields";
import { useActionForm } from "./form/useActionForm";
import { Badge, Button, cx, Panel, PublishBadge } from "./primitives";

/* ── a form bound to a server action ───────────────────────────────────── */

export function ActionForm<T>({
  id,
  title,
  schema,
  defaultValues,
  submit,
  errorPrefix,
  success,
  onSaved,
  children,
  footer,
  submitLabel = "Save",
}: {
  id: string;
  title?: ReactNode;
  schema: z.ZodType<FieldValues, FieldValues>;
  defaultValues: FieldValues;
  submit(values: FieldValues): Promise<ActionResult<T>>;
  errorPrefix?: string;
  success?: string;
  onSaved?(data: T): void;
  children: ReactNode;
  /** Extra controls next to Save (rendered inside the form context). */
  footer?: ReactNode;
  submitLabel?: string;
}) {
  const { form, onSubmit, pending } = useActionForm({
    id,
    schema,
    defaultValues,
    submit,
    errorPrefix,
    success,
    onSaved,
  });
  return (
    <FormProvider {...form}>
      <form
        onSubmit={onSubmit}
        noValidate
        aria-label={typeof title === "string" ? title : undefined}
        className="flex min-w-0 flex-col gap-3"
      >
        {children}
        <ErrorSummary />
        <div className="sticky bottom-0 z-10 -mx-3 flex flex-wrap items-center gap-2 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur md:-mx-4 md:px-4">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
          {footer}
          <DirtyNote />
        </div>
      </form>
    </FormProvider>
  );
}

function DirtyNote() {
  const { isDirty } = useFormState();
  return isDirty ? (
    <span className="ml-auto text-[11px] text-warn">Unsaved changes</span>
  ) : null;
}

/* ── publication of one translation ────────────────────────────────────── */

function PublishState() {
  const value: unknown = useWatch({ name: "publishedAt" });
  // "Now" as of opening the form is precise enough for a badge.
  const [now] = useState(Date.now);
  const state = publishState(typeof value === "string" ? value : null, now);
  return <PublishBadge state={state} />;
}

/** "Publish now" / "Unpublish": change publishedAt and save in one step. */
function PublishButtons() {
  const { setValue } = useFormContext();
  const value: unknown = useWatch({ name: "publishedAt" });
  const published = typeof value === "string";
  return (
    <Button
      small
      onClick={(e) => {
        setValue("publishedAt", published ? null : new Date().toISOString(), {
          shouldDirty: true,
        });
        e.currentTarget.form?.requestSubmit();
      }}
    >
      {published ? "Unpublish and save" : "Publish now and save"}
    </Button>
  );
}

/* ── one language of an entity ─────────────────────────────────────────── */

export function TranslationForm<T>({
  formId,
  locale,
  schema,
  defaultValues,
  save,
  remove,
  publicUrl,
  alwaysPublished = false,
  children,
}: {
  formId: string;
  locale: ContentLocale;
  schema: z.ZodType<FieldValues, FieldValues>;
  defaultValues: FieldValues;
  save(values: FieldValues): Promise<ActionResult<T>>;
  /** Deletes this language (absent for the default language). */
  remove?: () => Promise<ActionResult<null>>;
  /** Where this translation is visible on the site, when it is. */
  publicUrl?: string | null;
  /**
   * No draft or schedule for this entity (the profile): the publish
   * controls are hidden and `save` keeps it published.
   */
  alwaysPublished?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <ActionForm
      id={formId}
      schema={schema}
      defaultValues={defaultValues}
      submit={save}
      errorPrefix="translation"
      success={`${LOCALE_LABELS[locale]} saved.`}
      footer={
        <>
          {alwaysPublished ? null : <PublishButtons />}
          {remove ? (
            <ConfirmButton
              label={`Delete ${locale.toUpperCase()}`}
              title={`Delete the ${LOCALE_LABELS[locale]} version?`}
              body="It disappears from the site in this language. The other languages stay."
              run={remove}
              onDone={() => router.refresh()}
            />
          ) : null}
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        {alwaysPublished ? null : <PublishState />}
        {publicUrl ? (
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            View on site
          </a>
        ) : null}
      </div>
      {children}
      {alwaysPublished ? null : (
        <DateTimeField
          name="publishedAt"
          label="Published at"
          hint="Empty = draft. A future time schedules it. Shown in your local time."
        />
      )}
    </ActionForm>
  );
}

/* ── side-by-side languages ────────────────────────────────────────────── */

type View = "both" | ContentLocale;

/**
 * One column per language, side by side on wide screens and stacked on
 * narrow ones; a switch shows one language at full width.
 */
export function LocaleColumns({
  columns,
}: {
  columns: Partial<Record<ContentLocale, ReactNode>>;
}) {
  const [view, setView] = useState<View>("both");
  const views: View[] = ["both", ...LOCALES];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div
        role="group"
        aria-label="Languages shown"
        className="flex gap-1 self-start rounded-md border border-line bg-surface p-0.5 text-xs"
      >
        {views.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={cx(
              "rounded px-2.5 py-1",
              view === v
                ? "bg-raised text-accent"
                : "text-muted hover:text-ink",
            )}
          >
            {v === "both" ? "Side by side" : LOCALE_LABELS[v]}
          </button>
        ))}
      </div>
      <div
        className={cx(
          "grid min-w-0 items-start gap-3 md:gap-4",
          view === "both" && "xl:grid-cols-2",
        )}
      >
        {LOCALES.map((locale) => (
          <div
            key={locale}
            lang={locale}
            className={cx(
              "min-w-0",
              view !== "both" && view !== locale && "hidden",
            )}
          >
            {columns[locale]}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The column of a language: its form, or (when there is no translation
 * yet) a choice to start from the default language or from scratch.
 */
export function TranslationColumn({
  locale,
  exists,
  canCopy,
  render,
}: {
  locale: ContentLocale;
  exists: boolean;
  /** A default-language version exists to start from. */
  canCopy: boolean;
  render(start: "existing" | "copy" | "empty"): ReactNode;
}) {
  const [start, setStart] = useState<"copy" | "empty" | null>(null);
  const title = (
    <span className="flex items-center gap-2">
      {LOCALE_LABELS[locale]}
      <span className="text-[11px] font-normal text-muted uppercase">
        {locale}
      </span>
    </span>
  );
  if (exists) return <Panel title={title}>{render("existing")}</Panel>;
  if (start) {
    return (
      <Panel
        title={title}
        actions={<Badge tone="warn">new, not saved yet</Badge>}
      >
        {render(start)}
      </Panel>
    );
  }
  return (
    <Panel title={title}>
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted">
          No {LOCALE_LABELS[locale]} version yet. Nothing shows on the{" "}
          {locale.toUpperCase()} site until one is saved and published.
        </p>
        <div className="flex flex-wrap gap-2">
          {canCopy && locale !== DEFAULT_CONTENT_LOCALE ? (
            <Button variant="primary" onClick={() => setStart("copy")}>
              Start from English
            </Button>
          ) : null}
          <Button onClick={() => setStart("empty")}>Start empty</Button>
        </div>
      </div>
    </Panel>
  );
}
