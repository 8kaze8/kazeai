"use client";

import type { ContentLocale } from "@/content/common";
import {
  profileTranslationSchema,
  type ProfileBase,
  type ProfileTranslation,
} from "@/content/profile";
import {
  saveProfileBase,
  saveProfileTranslation,
} from "@/server/actions/profile";
import { profileBaseInput } from "../../model/schemas";
import { StringListField, TextField } from "../form/fields";
import { BaseEditor, TranslationsEditor } from "./common";
import { SeoFields } from "./shared";

export function ProfileEditor({
  base,
  translations,
  siteUrl,
}: {
  base: ProfileBase;
  translations: Partial<Record<ContentLocale, ProfileTranslation>>;
  siteUrl: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="profile-base"
        schema={profileBaseInput}
        values={base}
        save={(v) => saveProfileBase(v as ProfileBase)}
      >
        <TextField
          name="cvPath"
          label="CV file"
          mono
          max={200}
          hint="Path in the documents bucket, served at /cv.pdf. Replace the file under Media."
        />
      </BaseEditor>
      <TranslationsEditor
        formPrefix="profile"
        translations={translations}
        schema={() => profileTranslationSchema}
        alwaysPublished
        save={(locale, v) => {
          const t = v as ProfileTranslation;
          // Always published: a new language (or one left as a draft or
          // scheduled before this rule) goes live on save. The server
          // stamps its own clock for "now".
          const live =
            t.publishedAt !== null && Date.parse(t.publishedAt) <= Date.now();
          return saveProfileTranslation({
            locale,
            translation: {
              ...t,
              publishedAt: live ? t.publishedAt : new Date().toISOString(),
            },
          });
        }}
        publicUrl={(locale) => `${siteUrl}/${locale}`}
        fields={() => (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField name="name" label="Name" max={80} />
              <TextField name="shortName" label="Short name" max={40} />
            </div>
            <TextField name="role" label="Role" max={120} />
            <TextField name="motto" label="Motto" max={120} />
            <StringListField
              name="mottoLines"
              label="Motto as set on the Desk"
              min={1}
              max={4}
              itemMax={60}
              hint="One entry per line, 1 to 4 lines."
            />
            <TextField
              name="tagline"
              label="Tagline"
              max={200}
              multiline
              rows={2}
              hint="One line under the role (CV, meta)."
            />
            <TextField
              name="intro"
              label="Intro"
              max={400}
              multiline
              rows={4}
              hint="The Desk's role paragraph."
            />
            <SeoFields />
          </>
        )}
      />
    </div>
  );
}
