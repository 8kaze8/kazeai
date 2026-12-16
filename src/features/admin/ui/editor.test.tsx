import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { profileTranslationSchema } from "@/content/profile";
import profileSeed from "../../../../supabase/seed/profile.json";
import { TranslationForm } from "./editor";
import { AdminProviders } from "./providers";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  usePathname: () => "/admin/profile",
}));

function form(alwaysPublished?: boolean) {
  return renderToStaticMarkup(
    <AdminProviders base="/admin">
      <TranslationForm
        formId="t"
        locale="tr"
        schema={profileTranslationSchema}
        defaultValues={profileSeed.translations.tr}
        save={async () => ({ ok: true, data: null })}
        alwaysPublished={alwaysPublished}
      >
        <p>fields</p>
      </TranslationForm>
    </AdminProviders>,
  );
}

describe("TranslationForm", () => {
  it("offers draft, schedule and unpublish by default", () => {
    const out = form();
    expect(out).toContain("Unpublish and save");
    expect(out).toContain("Published at");
  });

  it("hides every publish control for an always-published entity", () => {
    const out = form(true);
    expect(out).toContain("fields");
    expect(out).not.toMatch(/Unpublish|Publish now|Published at|Scheduled/);
  });
});
