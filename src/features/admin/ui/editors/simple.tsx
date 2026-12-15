"use client";

import type { FieldValues } from "react-hook-form";
import type { ContentLocale } from "@/content/common";
import type { LinkBase, LinkTranslation } from "@/content/link";
import type { SkillBase, SkillTranslation } from "@/content/skill";
import type {
  TimelineEntryBase,
  TimelineEntryTranslation,
} from "@/content/timeline";
import {
  createLink,
  deleteLink,
  deleteLinkTranslation,
  saveLinkTranslation,
  updateLink,
} from "@/server/actions/links";
import {
  createSkill,
  deleteSkill,
  deleteSkillTranslation,
  saveSkillTranslation,
  updateSkill,
} from "@/server/actions/skills";
import {
  createTimelineEntry,
  deleteTimelineEntry,
  deleteTimelineEntryTranslation,
  saveTimelineEntryTranslation,
  updateTimelineEntry,
} from "@/server/actions/timeline";
import { OPTIONS } from "../../model/options";
import {
  linkBaseForm,
  linkTranslationForm,
  skillBaseForm,
  skillTranslationForm,
  timelineBaseForm,
  timelineTranslationForm,
} from "../../model/schemas";
import { SelectField, TextField } from "../form/fields";
import {
  BaseEditor,
  CreateEntity,
  DeleteEntity,
  TranslationsEditor,
} from "./common";

/*
 * Editors for the small entities: links, timeline entries, skills.
 * Values arriving from forms were validated by the same zod schema the
 * action uses, hence the narrowing casts from FieldValues.
 */

type Tr<T> = Partial<Record<ContentLocale, T>>;
const withoutSort = <T extends { sortOrder: number }>(b: T) => {
  const { sortOrder: _sort, ...rest } = b;
  void _sort;
  return rest;
};

export function KeyField({ editing }: { editing: boolean }) {
  return (
    <TextField
      name="key"
      label="Key"
      mono
      readOnly={editing}
      max={60}
      hint={
        editing
          ? "Stable id. It cannot change."
          : "Lower-case kebab-case, e.g. my-new-thing. Permanent."
      }
    />
  );
}

export function StatusField() {
  return <SelectField name="status" label="Status" options={OPTIONS.status} />;
}

/* ── links ─────────────────────────────────────────────────────────────── */

function LinkBaseFields({ editing }: { editing: boolean }) {
  return (
    <>
      <KeyField editing={editing} />
      <StatusField />
      <SelectField name="kind" label="Kind" options={OPTIONS.linkKind} />
      <TextField
        name="url"
        label="URL"
        mono
        max={500}
        hint="https://…, mailto:… or a site path like /cv.pdf"
        className="sm:col-span-2"
      />
      <SelectField name="icon" label="Icon" options={OPTIONS.icon} />
    </>
  );
}

const NEW_LINK = {
  key: "",
  status: "draft",
  kind: "profile",
  url: "https://",
  icon: "folder",
};

export function NewLink() {
  return (
    <CreateEntity
      entity="links"
      schema={linkBaseForm}
      values={NEW_LINK}
      create={(v) => createLink({ base: v as Omit<LinkBase, "sortOrder"> })}
    >
      <LinkBaseFields editing={false} />
    </CreateEntity>
  );
}

export function LinkEditor({
  id,
  base,
  translations,
}: {
  id: string;
  base: LinkBase;
  translations: Tr<LinkTranslation>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="link-base"
        schema={linkBaseForm}
        values={withoutSort(base)}
        save={(v) => updateLink({ id, base: v as Omit<LinkBase, "sortOrder"> })}
      >
        <LinkBaseFields editing />
      </BaseEditor>
      <TranslationsEditor
        formPrefix="link"
        translations={translations}
        baseHidden={base.status === "draft"}
        schema={() => linkTranslationForm}
        save={(locale, v: FieldValues) =>
          saveLinkTranslation({
            id,
            locale,
            translation: v as LinkTranslation,
          })
        }
        remove={(locale) => deleteLinkTranslation({ id, locale })}
        fields={() => (
          <>
            <TextField
              name="label"
              label="Label"
              max={60}
              hint="Email, CV as PDF…"
            />
            <TextField
              name="text"
              label="Shown text"
              max={120}
              hint="hey@kazeai.dev, cv.pdf…"
            />
          </>
        )}
      />
      <DeleteEntity
        entity="links"
        label={base.key}
        run={() => deleteLink({ id })}
      />
    </div>
  );
}

/* ── timeline ──────────────────────────────────────────────────────────── */

function TimelineBaseFields({ editing }: { editing: boolean }) {
  return (
    <>
      <KeyField editing={editing} />
      <StatusField />
      <SelectField
        name="kind"
        label="Kind"
        options={OPTIONS.timelineKind}
        hint="work = roles and companies; stage = talks and workshops."
      />
    </>
  );
}

export function NewTimelineEntry() {
  return (
    <CreateEntity
      entity="timeline"
      schema={timelineBaseForm}
      values={{ key: "", status: "draft", kind: "work" }}
      create={(v) =>
        createTimelineEntry({
          base: v as Omit<TimelineEntryBase, "sortOrder">,
        })
      }
    >
      <TimelineBaseFields editing={false} />
    </CreateEntity>
  );
}

export function TimelineEditor({
  id,
  base,
  translations,
}: {
  id: string;
  base: TimelineEntryBase;
  translations: Tr<TimelineEntryTranslation>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="timeline-base"
        schema={timelineBaseForm}
        values={withoutSort(base)}
        save={(v) =>
          updateTimelineEntry({
            id,
            base: v as Omit<TimelineEntryBase, "sortOrder">,
          })
        }
      >
        <TimelineBaseFields editing />
      </BaseEditor>
      <TranslationsEditor
        formPrefix="timeline"
        translations={translations}
        baseHidden={base.status === "draft"}
        schema={() => timelineTranslationForm}
        save={(locale, v) =>
          saveTimelineEntryTranslation({
            id,
            locale,
            translation: v as TimelineEntryTranslation,
          })
        }
        remove={(locale) => deleteTimelineEntryTranslation({ id, locale })}
        fields={() => (
          <>
            <TextField
              name="whenLabel"
              label="When"
              max={40}
              hint="Dec 2025 – now, Earlier quests…"
            />
            <TextField name="title" label="Title" max={160} />
            <TextField
              name="detail"
              label="Detail (optional)"
              max={400}
              multiline
              empty="null"
            />
          </>
        )}
      />
      <DeleteEntity
        entity="timeline"
        label={base.key}
        run={() => deleteTimelineEntry({ id })}
      />
    </div>
  );
}

/* ── skills ────────────────────────────────────────────────────────────── */

function SkillBaseFields({ editing }: { editing: boolean }) {
  return (
    <>
      <KeyField editing={editing} />
      <StatusField />
    </>
  );
}

export function NewSkill() {
  return (
    <CreateEntity
      entity="skills"
      schema={skillBaseForm}
      values={{ key: "", status: "draft" }}
      create={(v) => createSkill({ base: v as Omit<SkillBase, "sortOrder"> })}
    >
      <SkillBaseFields editing={false} />
    </CreateEntity>
  );
}

export function SkillEditor({
  id,
  base,
  translations,
}: {
  id: string;
  base: SkillBase;
  translations: Tr<SkillTranslation>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <BaseEditor
        formId="skill-base"
        schema={skillBaseForm}
        values={withoutSort(base)}
        save={(v) =>
          updateSkill({ id, base: v as Omit<SkillBase, "sortOrder"> })
        }
      >
        <SkillBaseFields editing />
      </BaseEditor>
      <TranslationsEditor
        formPrefix="skill"
        translations={translations}
        baseHidden={base.status === "draft"}
        schema={() => skillTranslationForm}
        save={(locale, v) =>
          saveSkillTranslation({
            id,
            locale,
            translation: v as SkillTranslation,
          })
        }
        remove={(locale) => deleteSkillTranslation({ id, locale })}
        fields={() => <TextField name="name" label="Name" max={60} />}
      />
      <DeleteEntity
        entity="skills"
        label={base.key}
        run={() => deleteSkill({ id })}
      />
    </div>
  );
}
