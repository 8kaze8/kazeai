"use client";

import { useFormContext, useWatch } from "react-hook-form";
import type { ContentLocale } from "@/content/common";
import type { PostBase, PostKind, PostTranslation } from "@/content/post";
import {
  createPost,
  deletePost,
  deletePostTranslation,
  savePostTranslation,
  updatePost,
} from "@/server/actions/posts";
import { OPTIONS } from "../../model/options";
import { postBaseForm, postTranslationForm } from "../../model/schemas";
import { tagify } from "../../model/text";
import {
  DateField,
  NumberField,
  SelectField,
  StringListField,
  TextField,
} from "../form/fields";
import { MarkdownField } from "../markdown/MarkdownField";
import { Button } from "../primitives";
import {
  BaseEditor,
  CreateEntity,
  DeleteEntity,
  TranslationsEditor,
} from "./common";
import { SeoFields, SlugField } from "./shared";
import { KeyField, StatusField } from "./simple";

type PostBaseInput = Omit<PostBase, "sortOrder">;

function PostBaseFields({
  editing,
  media,
}: {
  editing: boolean;
  media: string[];
}) {
  return (
    <>
      <KeyField editing={editing} />
      <StatusField />
      <SelectField name="kind" label="Kind" options={OPTIONS.postKind} />
      <DateField
        name="dated"
        label="Date"
        hint="Printed on the post, the same in every language. Articles need one."
      />
      <SelectField
        name="coverPath"
        label="Cover image"
        nullable
        nullLabel="No cover"
        options={media.map((m) => ({ value: m, label: m }))}
        hint="From Media. Upload there first."
      />
    </>
  );
}

export function NewPost({ media }: { media: string[] }) {
  return (
    <CreateEntity
      entity="posts"
      schema={postBaseForm}
      values={{
        key: "",
        status: "draft",
        kind: "article",
        dated: new Date().toISOString().slice(0, 10),
        coverPath: null,
      }}
      create={(v) => createPost({ base: v as PostBaseInput })}
    >
      <PostBaseFields editing={false} media={media} />
    </CreateEntity>
  );
}

/** Words / 200, at least one minute. */
function ReadingTime() {
  const { setValue } = useFormContext();
  const body: unknown = useWatch({ name: "bodyMd" });
  const words =
    typeof body === "string" ? body.split(/\s+/).filter(Boolean).length : 0;
  return (
    <Button
      small
      className="mb-5"
      disabled={words === 0}
      onClick={() =>
        setValue("readingMinutes", Math.max(1, Math.round(words / 200)), {
          shouldDirty: true,
          shouldValidate: true,
        })
      }
    >
      Estimate ({words} words)
    </Button>
  );
}

function PostTranslationFields({
  kind,
  locale,
}: {
  kind: PostKind;
  locale: ContentLocale;
}) {
  const article = kind === "article";
  return (
    <>
      <TextField name="title" label="Title" max={160} />
      <SlugField from="title" max={120} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField name="category" label="Category" max={60} />
        <StringListField
          name="tags"
          label="Tags"
          max={12}
          placeholder="#AI"
          mono
          transform={tagify}
          hint="Upper-case hashtags, e.g. #AI. Up to 12."
        />
      </div>
      {article ? (
        <>
          <TextField
            name="subtitle"
            label="Subtitle"
            max={300}
            multiline
            rows={2}
            empty="null"
          />
          <MarkdownField
            name="bodyMd"
            label="Body (markdown)"
            max={200000}
            empty="null"
            locale={locale}
          />
          <div className="flex items-end gap-2">
            <NumberField
              name="readingMinutes"
              label="Reading time (minutes)"
              min={1}
              max={240}
              nullable
              className="w-48"
            />
            <ReadingTime />
          </div>
        </>
      ) : (
        <p className="text-xs text-muted">
          Samples have no subtitle, body or reading time: they sit on the
          Research Lab pile as placeholders.
        </p>
      )}
      <SeoFields />
    </>
  );
}

export function PostEditor({
  id,
  base,
  translations,
  media,
  siteUrl,
}: {
  id: string;
  base: PostBase;
  translations: Partial<Record<ContentLocale, PostTranslation>>;
  media: string[];
  siteUrl: string;
}) {
  const { sortOrder: _sort, ...values } = base;
  void _sort;
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="post-base"
        schema={postBaseForm}
        values={values}
        save={(v) => updatePost({ id, base: v as PostBaseInput })}
      >
        <PostBaseFields editing media={media} />
      </BaseEditor>
      <TranslationsEditor
        key={base.kind}
        formPrefix="post"
        translations={translations}
        baseHidden={base.status === "draft"}
        schema={() => postTranslationForm(base.kind)}
        save={(locale, v) =>
          savePostTranslation({
            id,
            locale,
            translation: v as PostTranslation,
          })
        }
        remove={(locale) => deletePostTranslation({ id, locale })}
        publicUrl={(locale, t) =>
          typeof t.slug === "string"
            ? `${siteUrl}/${locale}/research/${t.slug}`
            : null
        }
        fields={(locale) => (
          <PostTranslationFields kind={base.kind} locale={locale} />
        )}
      />
      <DeleteEntity
        entity="posts"
        label={base.key}
        run={() => deletePost({ id })}
      />
    </div>
  );
}
