"use client";

import type { ContentLocale } from "@/content/common";
import { demoContentSchemas, type DemoKey } from "@/content/demo";
import type { QuestBase } from "@/content/quest";
import {
  createQuest,
  deleteQuest,
  deleteQuestTranslation,
  saveQuestTranslation,
  updateQuest,
} from "@/server/actions/quests";
import { OPTIONS } from "../../model/options";
import {
  questBaseForm,
  questTranslationForm,
  type questTranslationAny,
} from "../../model/schemas";
import type { z } from "zod";
import {
  CheckboxField,
  NumberField,
  SelectField,
  TextField,
} from "../form/fields";
import { SchemaFields } from "../form/SchemaFields";
import { MarkdownField } from "../markdown/MarkdownField";
import {
  BaseEditor,
  CreateEntity,
  DeleteEntity,
  TranslationsEditor,
} from "./common";
import { ChipsField, FactsField, SeoFields, SlugField } from "./shared";
import { KeyField, StatusField } from "./simple";

type QuestTranslation = z.infer<typeof questTranslationAny>;
type QuestBaseInput = Omit<QuestBase, "sortOrder">;

function QuestBaseFields({ editing }: { editing: boolean }) {
  return (
    <>
      <KeyField editing={editing} />
      <StatusField />
      <SelectField name="icon" label="Icon" options={OPTIONS.icon} />
      <SelectField
        name="accent"
        label="Accent colour"
        options={OPTIONS.accent}
      />
      <NumberField
        name="roomSpan"
        label="Room span"
        min={3}
        max={12}
        hint="Columns of the Dungeon's 12-column grid (3–12)."
      />
      <SelectField
        name="demoKey"
        label="Demo"
        options={OPTIONS.demoKey}
        hint="Which interactive demo the quest window shows. Its copy is per language."
      />
      <CheckboxField
        name="isSecret"
        label="Secret quest"
        hint="Never public, whatever its status."
      />
    </>
  );
}

const NEW_QUEST: QuestBaseInput = {
  key: "",
  status: "draft",
  icon: "quests",
  accent: "cyan",
  roomSpan: 4,
  demoKey: "none",
  isSecret: false,
};

export function NewQuest() {
  return (
    <CreateEntity
      entity="quests"
      schema={questBaseForm}
      values={NEW_QUEST}
      create={(v) => createQuest({ base: v as QuestBaseInput })}
    >
      <QuestBaseFields editing={false} />
    </CreateEntity>
  );
}

function QuestTranslationFields({ demoKey }: { demoKey: DemoKey }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField name="name" label="Name" max={80} />
        <SlugField from="name" max={80} />
        <TextField
          name="location"
          label="Location"
          max={120}
          hint="The “where” line under the title."
        />
        <TextField
          name="headlineMetric"
          label="Headline metric"
          max={40}
          hint="The amber number on the room: 13 pipelines."
        />
      </div>
      <TextField
        name="summary"
        label="Summary"
        max={200}
        multiline
        rows={2}
        hint="The short line on the Dungeon room."
      />
      <MarkdownField
        name="bodyMd"
        label="Lead paragraph (markdown)"
        max={20000}
      />
      <FactsField name="facts" label="Facts" />
      <ChipsField name="builtWith" label="Built with" />
      <SeoFields />
      {demoKey !== "none" ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-ink">
            Demo copy <span className="font-mono text-muted">({demoKey})</span>
          </h3>
          <SchemaFields
            schema={demoContentSchemas[demoKey]}
            name="demoContent"
          />
        </section>
      ) : null}
    </>
  );
}

export function QuestEditor({
  id,
  base,
  translations,
  siteUrl,
}: {
  id: string;
  base: QuestBase;
  translations: Partial<Record<ContentLocale, QuestTranslation>>;
  siteUrl: string;
}) {
  const { sortOrder: _sort, ...baseValues } = base;
  void _sort;
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="quest-base"
        schema={questBaseForm}
        values={baseValues}
        save={(v) => updateQuest({ id, base: v as QuestBaseInput })}
      >
        <QuestBaseFields editing />
      </BaseEditor>
      <TranslationsEditor
        // A new demo means new demo forms.
        key={base.demoKey}
        formPrefix="quest"
        translations={translations}
        baseHidden={base.status === "draft" || base.isSecret}
        schema={() => questTranslationForm(base.demoKey)}
        save={(locale, v) =>
          saveQuestTranslation({
            id,
            locale,
            translation: v as QuestTranslation,
          })
        }
        remove={(locale) => deleteQuestTranslation({ id, locale })}
        publicUrl={(locale, t) =>
          typeof t.slug === "string"
            ? `${siteUrl}/${locale}/quests/${t.slug}`
            : null
        }
        fields={() => <QuestTranslationFields demoKey={base.demoKey} />}
      />
      <DeleteEntity
        entity="quests"
        label={base.key}
        run={() => deleteQuest({ id })}
        extra="Loot that belongs to it must be changed or deleted first."
      />
    </div>
  );
}
