"use client";

import { useRouter } from "next/navigation";
import type { FieldValues } from "react-hook-form";
import { blockSchemas, type BlockKey } from "@/content/blocks";
import type { ContentLocale } from "@/content/common";
import { deleteBlock, saveBlock } from "@/server/actions/blocks";
import {
  DEFAULT_CONTENT_LOCALE,
  LOCALE_LABELS,
  LOCALES,
} from "../../model/entities";
import { defaultValue } from "../../model/zodForm";
import { ConfirmButton } from "../ConfirmButton";
import { ActionForm, LocaleColumns, TranslationColumn } from "../editor";
import { SchemaFields } from "../form/SchemaFields";

/**
 * A content block in every language, side by side. The form is generated
 * from the block's zod schema; the same schema validates it on save.
 */
export function BlockEditor({
  blockKey,
  data,
}: {
  blockKey: BlockKey;
  data: Partial<Record<ContentLocale, FieldValues>>;
}) {
  const router = useRouter();
  const schema = blockSchemas[blockKey];
  const fallback = data[DEFAULT_CONTENT_LOCALE];
  return (
    <LocaleColumns
      columns={Object.fromEntries(
        LOCALES.map((locale) => {
          const existing = data[locale];
          return [
            locale,
            <TranslationColumn
              key={locale}
              locale={locale}
              exists={existing !== undefined}
              canCopy={fallback !== undefined}
              render={(start) => (
                <ActionForm
                  id={`block-${blockKey}-${locale}`}
                  schema={schema}
                  defaultValues={
                    start === "existing" && existing
                      ? existing
                      : start === "copy" && fallback
                        ? fallback
                        : (defaultValue(schema) as FieldValues)
                  }
                  submit={(v) => saveBlock({ key: blockKey, locale, data: v })}
                  errorPrefix="data"
                  success={`${LOCALE_LABELS[locale]} saved.`}
                  footer={
                    locale !== DEFAULT_CONTENT_LOCALE && existing ? (
                      <ConfirmButton
                        label={`Delete ${locale.toUpperCase()}`}
                        title={`Delete the ${LOCALE_LABELS[locale]} block?`}
                        body="This language then shows the English copy until a new version is saved."
                        run={() => deleteBlock({ key: blockKey, locale })}
                        onDone={() => router.refresh()}
                      />
                    ) : null
                  }
                >
                  {existing === undefined ? (
                    <p className="text-xs text-muted">
                      Until this is saved, the {locale.toUpperCase()} site shows
                      the English copy.
                    </p>
                  ) : null}
                  <SchemaFields schema={schema} />
                </ActionForm>
              )}
            />,
          ];
        }),
      )}
    />
  );
}
