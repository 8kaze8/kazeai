"use client";

import type { ContentLocale } from "@/content/common";
import type { LootBase, LootKind, LootTranslation } from "@/content/loot";
import {
  createLootItem,
  deleteLootItem,
  deleteLootItemTranslation,
  saveLootItemTranslation,
  updateLootItem,
} from "@/server/actions/loot";
import { OPTIONS } from "../../model/options";
import { lootBaseForm, lootTranslationForm } from "../../model/schemas";
import { SelectField, TextField } from "../form/fields";
import {
  BaseEditor,
  CreateEntity,
  DeleteEntity,
  TranslationsEditor,
} from "./common";
import { KeyField, StatusField } from "./simple";

type LootBaseInput = Omit<LootBase, "sortOrder">;

function LootBaseFields({
  editing,
  quests,
}: {
  editing: boolean;
  quests: string[];
}) {
  return (
    <>
      <KeyField editing={editing} />
      <StatusField />
      <SelectField
        name="kind"
        label="Kind"
        options={OPTIONS.lootKind}
        hint="Results come from quests or the door; curios from events."
      />
      <SelectField name="tier" label="Tier" options={OPTIONS.lootTier} />
      <SelectField
        name="trigger"
        label="Found by"
        options={OPTIONS.lootTrigger}
        hint="quest = opening the quest below; friend = the Sealed Door."
      />
      <SelectField
        name="questKey"
        label="Quest"
        nullable
        nullLabel="None (not a quest result)"
        options={quests.map((q) => ({ value: q, label: q }))}
        hint="Required exactly when “Found by” is quest."
      />
      <SelectField name="icon" label="Icon" options={OPTIONS.icon} />
    </>
  );
}

export function NewLootItem({ quests }: { quests: string[] }) {
  return (
    <CreateEntity
      entity="loot"
      schema={lootBaseForm}
      values={{
        key: "",
        status: "draft",
        kind: "curio",
        tier: "common",
        trigger: "fed",
        questKey: null,
        icon: "loot",
      }}
      create={(v) => createLootItem({ base: v as LootBaseInput })}
    >
      <LootBaseFields editing={false} quests={quests} />
    </CreateEntity>
  );
}

function LootTranslationFields({ kind }: { kind: LootKind }) {
  return (
    <>
      <TextField name="name" label="Name" max={80} />
      <TextField
        name="value"
        label="Value"
        max={160}
        multiline
        rows={2}
        hint="The real result the item stands for."
      />
      <TextField
        name="how"
        label={
          kind === "curio"
            ? "How to find it"
            : "How to find it (results: leave empty)"
        }
        max={160}
        multiline
        rows={2}
        empty="null"
      />
    </>
  );
}

export function LootEditor({
  id,
  base,
  translations,
  quests,
}: {
  id: string;
  base: LootBase;
  translations: Partial<Record<ContentLocale, LootTranslation>>;
  quests: string[];
}) {
  const { sortOrder: _sort, ...values } = base;
  void _sort;
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="loot-base"
        schema={lootBaseForm}
        values={values}
        save={(v) => updateLootItem({ id, base: v as LootBaseInput })}
      >
        <LootBaseFields editing quests={quests} />
      </BaseEditor>
      <TranslationsEditor
        key={base.kind}
        formPrefix="loot"
        translations={translations}
        baseHidden={base.status === "draft"}
        schema={() => lootTranslationForm(base.kind)}
        save={(locale, v) =>
          saveLootItemTranslation({
            id,
            locale,
            translation: v as LootTranslation,
          })
        }
        remove={(locale) => deleteLootItemTranslation({ id, locale })}
        fields={() => <LootTranslationFields kind={base.kind} />}
      />
      <DeleteEntity
        entity="loot"
        label={base.key}
        run={() => deleteLootItem({ id })}
        extra="Visitors who already found it keep its key in their saved progress."
      />
    </div>
  );
}
