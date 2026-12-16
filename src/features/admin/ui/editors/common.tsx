"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";
import type { FieldValues } from "react-hook-form";
import type { z } from "zod";
import type { ContentLocale } from "@/content/common";
import {
  DEFAULT_CONTENT_LOCALE,
  ENTITIES,
  LOCALES,
  type EntityName,
} from "../../model/entities";
import type { ActionResult } from "../../model/result";
import { defaultValue } from "../../model/zodForm";
import { ConfirmButton } from "../ConfirmButton";
import {
  ActionForm,
  LocaleColumns,
  TranslationColumn,
  TranslationForm,
} from "../editor";
import { Button, Panel } from "../primitives";
import { useAdminHref } from "../providers";

type Schema = z.ZodType<FieldValues, FieldValues>;
type Translations = Partial<Record<ContentLocale, FieldValues>>;

/** The per-language columns of one entity row. */
export function TranslationsEditor({
  formPrefix,
  translations,
  schema,
  save,
  remove,
  publicUrl,
  fields,
  baseHidden,
  alwaysPublished,
}: {
  formPrefix: string;
  translations: Translations;
  schema: (locale: ContentLocale) => Schema;
  save(locale: ContentLocale, values: FieldValues): Promise<ActionResult>;
  /** Deletes a non-default language; omit when languages cannot be deleted. */
  remove?(locale: ContentLocale): Promise<ActionResult>;
  publicUrl?(locale: ContentLocale, t: FieldValues): string | null;
  fields(locale: ContentLocale): ReactNode;
  /** The base row is a draft: no language is public whatever its state. */
  baseHidden?: boolean;
  /** No draft or schedule (the profile): see `TranslationForm`. */
  alwaysPublished?: boolean;
}) {
  const fallback = translations[DEFAULT_CONTENT_LOCALE];
  return (
    <div className="flex flex-col gap-2">
      {baseHidden ? (
        <p className="rounded-md border border-warn/40 bg-warn/5 px-3 py-2 text-xs text-warn">
          The settings above say <b>Draft</b>: nothing below is public until the
          status is Published, whatever each language says.
        </p>
      ) : null}
      <LocaleColumns
        columns={Object.fromEntries(
          LOCALES.map((locale) => {
            const existing = translations[locale];
            return [
              locale,
              <TranslationColumn
                key={locale}
                locale={locale}
                exists={existing !== undefined}
                canCopy={fallback !== undefined}
                render={(start) => {
                  const values: FieldValues =
                    start === "existing" && existing
                      ? existing
                      : start === "copy" && fallback
                        ? { ...fallback, publishedAt: null }
                        : (defaultValue(schema(locale)) as FieldValues);
                  const live =
                    existing && typeof existing.publishedAt === "string"
                      ? (publicUrl?.(locale, existing) ?? null)
                      : null;
                  return (
                    <TranslationForm
                      formId={`${formPrefix}-${locale}`}
                      locale={locale}
                      schema={schema(locale)}
                      defaultValues={values}
                      save={(v) => save(locale, v)}
                      remove={
                        remove && locale !== DEFAULT_CONTENT_LOCALE && existing
                          ? () => remove(locale)
                          : undefined
                      }
                      publicUrl={baseHidden ? null : live}
                      alwaysPublished={alwaysPublished}
                    >
                      {fields(locale)}
                    </TranslationForm>
                  );
                }}
              />,
            ];
          }),
        )}
      />
    </div>
  );
}

/** The language-neutral settings of a row. */
export function BaseEditor({
  formId,
  schema,
  values,
  save,
  children,
}: {
  formId: string;
  schema: Schema;
  values: FieldValues;
  save(values: FieldValues): Promise<ActionResult>;
  children: ReactNode;
}) {
  return (
    <Panel title="Settings (all languages)">
      <ActionForm
        id={formId}
        schema={schema}
        defaultValues={values}
        submit={save}
        errorPrefix="base"
        success="Settings saved."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {children}
        </div>
      </ActionForm>
    </Panel>
  );
}

/** Deletes the whole row (every language) and returns to the list. */
export function DeleteEntity({
  entity,
  label,
  run,
  extra,
}: {
  entity: EntityName;
  label: string;
  run(): Promise<ActionResult>;
  extra?: ReactNode;
}) {
  const router = useRouter();
  const href = useAdminHref();
  return (
    <Panel title="Danger zone">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Deletes this {ENTITIES[entity].singular} in every language. {extra}
        </p>
        <ConfirmButton
          small={false}
          label={`Delete ${ENTITIES[entity].singular}`}
          title={`Delete “${label}”?`}
          body="Every language of it is removed from the database and the site. This cannot be undone."
          run={run}
          onDone={() => router.push(href(`/admin/${entity}`) as Route)}
        />
      </div>
    </Panel>
  );
}

/** "New …" button: a dialog with the base form; opens the editor after. */
export function CreateEntity({
  entity,
  schema,
  values,
  create,
  children,
}: {
  entity: EntityName;
  schema: Schema;
  values: FieldValues;
  create(values: FieldValues): Promise<ActionResult<{ id: string }>>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const href = useAdminHref();
  const { singular } = ENTITIES[entity];
  return (
    <>
      <Button variant="primary" onClick={() => dialog.current?.showModal()}>
        New {singular}
      </Button>
      <dialog
        ref={dialog}
        aria-label={`New ${singular}`}
        className="m-auto max-h-[90dvh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-line bg-surface p-0 text-ink"
      >
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">New {singular}</h2>
            <Button
              variant="ghost"
              small
              onClick={() => dialog.current?.close()}
            >
              Close
            </Button>
          </div>
          <p className="text-xs text-muted">
            Starts as a draft. Add the languages on the next page. The key
            cannot be changed later.
          </p>
          <ActionForm
            id={`new-${entity}`}
            schema={schema}
            defaultValues={values}
            submit={create}
            errorPrefix="base"
            success={`Created. Now add the languages.`}
            submitLabel="Create"
            onSaved={(data) => {
              dialog.current?.close();
              router.push(href(`/admin/${entity}/${data.id}`) as Route);
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">{children}</div>
          </ActionForm>
        </div>
      </dialog>
    </>
  );
}
