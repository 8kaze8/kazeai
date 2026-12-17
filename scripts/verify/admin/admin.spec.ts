import { createHmac } from "node:crypto";
import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

/*
 * Clicks through the admin against a production build on the local stack
 * (./stack.sh up; build with the stack's URL + anon key, CONTENT_SOURCE=
 * supabase and ./public-probe.tsx copied to src/app/[locale]/(os)/
 * zz-verify/page.tsx). Proves: login, every editor renders, create /
 * update / delete / reorder / publish through the UI, the public cached
 * reads change after each write, the guard, mobile layout, and that a
 * non-admin JWT is refused by the database itself.
 */

const GATEWAY = process.env.ADMIN_E2E_GATEWAY ?? "http://127.0.0.1:54341";
const SECRET = "p8-local-jwt-secret-that-is-at-least-32-characters";
const ADMIN = { email: "admin@local.test", password: "local-admin-password" };
const USER = { email: "user@local.test", password: "local-user-password" };

function jwt(claims: Record<string, unknown>): string {
  const b64 = (o: unknown) =>
    Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ exp: 2000000000, ...claims })}`;
  return `${head}.${createHmac("sha256", SECRET).update(head).digest("base64url")}`;
}
const SERVICE = jwt({ role: "service_role" });
const NON_ADMIN = jwt({
  role: "authenticated",
  sub: "22222222-2222-4222-8222-222222222222",
  email: USER.email,
  app_metadata: { provider: "email" },
});
/** The admin account after the password only (no second factor yet). */
const ADMIN_AAL1 = jwt({
  role: "authenticated",
  sub: "11111111-1111-4111-8111-111111111111",
  email: ADMIN.email,
  app_metadata: { provider: "email", role: "admin" },
  aal: "aal1",
});

/** What the cached public data layer returns right now. */
async function publicData(request: APIRequestContext, locale: "en" | "tr") {
  const res = await request.get(`/${locale}/zz-verify`);
  expect(res.status()).toBe(200);
  const html = await res.text();
  const raw = /<pre id="verify">([\s\S]*?)<\/pre>/.exec(html)?.[1] ?? "";
  const text = raw
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
  return JSON.parse(text) as {
    profile: string | null;
    quests: [string, string, string][];
    quest: string | null;
    alternates: { locale: string; slug: string }[];
    skills: string[];
    links: string[];
    timeline: string[];
    loot: string[];
    posts: [string, string, string][];
    postsMissing: { key: string }[];
    notFound: string;
  };
}

/** A row straight from the database (service role). */
async function db(request: APIRequestContext, path: string) {
  const res = await request.get(`${GATEWAY}/rest/v1/${path}`, {
    headers: { Authorization: `Bearer ${SERVICE}` },
  });
  expect(res.ok()).toBe(true);
  return (await res.json()) as Record<string, unknown>[];
}

const errors: string[] = [];
/** Server Action requests sent by the browser (POST with a Next-Action header). */
const ops: string[] = [];
function watch(page: Page) {
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("request", (r) => {
    if (r.method() === "POST" && r.headers()["next-action"]) ops.push(r.url());
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(
        `console: ${m.text()} @ ${m.location().url} (${test.info().title})`,
      );
    }
  });
  page.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(`http ${r.status()}: ${r.url()} (${test.info().title})`);
  });
}

/** Waits for a success toast, then dismisses it (so the next wait is fresh). */
async function toast(page: Page, text: string | RegExp) {
  const t = page.locator('[data-toast="ok"]').filter({ hasText: text }).first();
  await expect(t).toBeVisible();
  await t.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.locator('[data-toast="ok"]')).toHaveCount(0);
}

/** Opens an editor from a list and waits until it has rendered. */
async function openItem(p: Page, link: Locator) {
  const href = await link.getAttribute("href");
  await link.click();
  await expect(p).toHaveURL(new RegExp(`${href}$`));
  await expect(
    p.locator("#admin-main div[lang]").filter({ visible: true }).first(),
  ).toBeVisible();
}

const column = (page: Page, locale: "en" | "tr"): Locator =>
  page.locator(`#admin-main div[lang="${locale}"]`).filter({ visible: true });

async function login(page: Page, who = ADMIN) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // The admin's second step (the stand-in gateway accepts 123456).
  if (who.email === ADMIN.email && who.password === ADMIN.password) {
    await page.getByLabel("Authenticator code").fill("123456");
    await page.getByRole("button", { name: "Verify" }).click();
  }
}

test.describe.configure({ mode: "serial" });

let page: Page;
test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  watch(page);
});
test.afterAll(async () => {
  await page.close();
});

test("logged out: /admin redirects to the login page, which renders", async () => {
  await page.goto("/admin/quests");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(
    page.getByRole("heading", { name: "KAZEOS ADMIN" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("wrong password and non-admin accounts are refused alike", async () => {
  await login(page, { email: ADMIN.email, password: "nope" });
  await expect(page.locator("#login-error")).toHaveText("Invalid credentials.");
  await login(page, USER);
  await expect(page.locator("#login-error")).toHaveText("Invalid credentials.");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("the password alone is not enough: the code is required", async () => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Authenticator code").fill("000000");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.locator("#login-error")).toHaveText("Invalid code.");
  // A password-only (aal1) session stays outside the dashboard…
  await page.goto("/admin/quests");
  await expect(page).toHaveURL(/\/admin\/login$/);
  // …and comes back to the code step, not the password.
  await expect(page.getByLabel("Authenticator code")).toBeVisible();
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("an admin without an authenticator sets one up on first sign-in", async () => {
  const fresh = { email: "fresh@local.test", password: "local-fresh-password" };
  await login(page, fresh);
  await expect(page.getByAltText("Authenticator QR code")).toBeVisible();
  await expect(page.getByText("LOCALTESTSECRET")).toBeVisible();
  await page.getByLabel("Authenticator code").fill("123456");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  // Next time: the code step, no QR.
  await login(page, fresh);
  await expect(page.getByLabel("Authenticator code")).toBeVisible();
  await expect(page.getByAltText("Authenticator QR code")).toHaveCount(0);
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("admin signs in and sees the dashboard", async () => {
  await login(page);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("every list and editor renders live data", async () => {
  for (const [nav, heading] of [
    ["Profile", "Profile"],
    ["Links", "Links"],
    ["Quests", "Quests"],
    ["Loot", "Loot"],
    ["Timeline", "Timeline"],
    ["Skills", "Skills"],
    ["Posts", "Posts"],
    ["Content blocks", "Content blocks"],
    ["Media & CV", "Media & CV"],
  ] as const) {
    await page
      .getByRole("navigation", { name: "Admin sections" })
      .getByRole("link", { name: nav })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
  }
  for (const [list, item] of [
    ["/admin/quests", "The Creative Factory"],
    ["/admin/loot", "Hammer of the Endless Forge"],
    [
      "/admin/posts",
      "Translating the ad is the easy part: notes from a production localization line",
    ],
    ["/admin/links", "Email"],
    ["/admin/timeline", null],
  ] as const) {
    await page.goto(list);
    const link = item
      ? page.getByRole("link", { name: item, exact: true })
      : page.locator("main ol a").filter({ visible: true }).first();
    await link.click();
    await expect(page.getByText("Settings (all languages)")).toBeVisible();
    await expect(
      column(page, "en").getByRole("button", { name: "Save", exact: true }),
    ).toBeVisible();
  }
  await page.goto("/admin/blocks/terminal.help");
  await expect(
    column(page, "tr").locator("summary", { hasText: "feed alba" }),
  ).toBeVisible();
  await expect(
    column(page, "tr").getByRole("textbox", { name: "Description" }).first(),
  ).toBeVisible();
});

test("create a skill, publish per language, reorder, delete", async ({
  request,
}) => {
  await page.goto("/admin/skills");
  await page.getByRole("button", { name: "New skill" }).click();
  const dialog = page.getByRole("dialog", { name: "New skill" });
  await dialog.getByLabel("Key").fill("p8 bad key");
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(
    dialog.getByText("Invalid string: must match pattern").first(),
  ).toBeVisible();
  await dialog.getByLabel("Key").fill("p8-test-skill");
  await dialog.getByLabel("Status").selectOption("published");
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(page).toHaveURL(/\/admin\/skills\/[0-9a-f-]{36}$/);

  // English: start empty, publish now.
  const en = column(page, "en");
  await en.getByRole("button", { name: "Start empty" }).click();
  await en.getByLabel("Name").fill("P8 Test Skill");
  await en.getByRole("button", { name: "Publish now and save" }).click();
  await toast(page, "English saved.");
  expect((await publicData(request, "en")).skills.at(-1)).toBe("P8 Test Skill");
  expect((await publicData(request, "tr")).skills).not.toContain(
    "P8 Test Skill",
  );

  // Turkish: from English, saved as a draft first, then published.
  const tr = column(page, "tr");
  await tr.getByRole("button", { name: "Start from English" }).click();
  await expect(tr.getByLabel("Name")).toHaveValue("P8 Test Skill");
  await tr.getByLabel("Name").fill("P8 Deneme Yeteneği");
  await tr.getByRole("button", { name: "Save", exact: true }).click();
  await toast(page, "Turkish saved.");
  expect((await publicData(request, "tr")).skills).not.toContain(
    "P8 Deneme Yeteneği",
  );
  await tr.getByRole("button", { name: "Publish now and save" }).click();
  await toast(page, "Turkish saved.");
  expect((await publicData(request, "tr")).skills.at(-1)).toBe(
    "P8 Deneme Yeteneği",
  );

  // Reorder: move it up one place.
  await page.goto("/admin/skills");
  const before = (await publicData(request, "en")).skills;
  await page.getByRole("button", { name: "Move p8-test-skill up" }).click();
  await expect
    .poll(async () => (await publicData(request, "en")).skills.at(-2))
    .toBe("P8 Test Skill");
  expect((await publicData(request, "en")).skills.at(-1)).toBe(before.at(-2));
  const sorted = await db(
    request,
    "skills?select=key,sort_order&order=sort_order",
  );
  expect(sorted.map((r) => r.sort_order)).toEqual(sorted.map((_, i) => i));

  // Delete the Turkish version, then the skill.
  await openItem(page, page.getByRole("link", { name: "P8 Test Skill" }));
  await column(page, "tr").getByRole("button", { name: "Delete TR" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await toast(page, "Deleted.");
  expect((await publicData(request, "tr")).skills).not.toContain(
    "P8 Deneme Yeteneği",
  );
  await page.getByRole("button", { name: "Delete skill" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page).toHaveURL(/\/admin\/skills$/);
  expect((await publicData(request, "en")).skills).not.toContain(
    "P8 Test Skill",
  );
  expect(await db(request, "skills?key=eq.p8-test-skill")).toEqual([]);
});

test("quest: base, translation, facts rows, demo copy, slug → alternates", async ({
  request,
}) => {
  await page.goto("/admin/quests");
  await openItem(
    page,
    page.getByRole("link", { name: "The Creative Factory", exact: true }),
  );
  const tr = column(page, "tr");

  const field = (name: string) => tr.locator(`[name="${name}"]`);

  // Name + a new facts row + demo copy, in Turkish.
  const trName = await field("name").inputValue();
  const trSlug = await field("slug").inputValue();
  await field("name").fill(`${trName} P8`);
  const facts = tr.locator('details:has([name="facts.heading"])').first();
  const rows = await tr
    .locator('[name$=".term"][name^="facts.items."]')
    .count();
  await facts.getByRole("button", { name: "+ Add" }).first().click();
  await field(`facts.items.${rows}.term`).fill("P8 term");
  await field(`facts.items.${rows}.detail`).fill("P8 detail");
  const heading = field("demoContent.pipeline.heading");
  const oldHeading = await heading.inputValue();
  await heading.fill(`${oldHeading} P8`);
  await field("slug").fill("yaratici-fabrika-p8");
  await tr.getByRole("button", { name: "Save", exact: true }).click();
  await toast(page, "Turkish saved.");

  const data = await publicData(request, "tr");
  expect(data.quests[0]).toEqual([
    "forge",
    "yaratici-fabrika-p8",
    `${trName} P8`,
  ]);
  expect((await publicData(request, "en")).alternates).toContainEqual({
    locale: "tr",
    slug: "yaratici-fabrika-p8",
  });
  const [row] = await db(
    request,
    "quest_translations?locale=eq.tr&slug=eq.yaratici-fabrika-p8&select=facts,demo_content",
  );
  expect(JSON.stringify(row?.facts)).toContain("P8 detail");
  expect(JSON.stringify(row?.demo_content)).toContain(`${oldHeading} P8`);

  // Reverting through the same form.
  await field("name").fill(trName);
  await facts.getByRole("button", { name: `Remove item ${rows + 1}` }).click();
  await heading.fill(oldHeading);
  await field("slug").fill(trSlug);
  await tr.getByRole("button", { name: "Save", exact: true }).click();
  await toast(page, "Turkish saved.");
  expect((await publicData(request, "tr")).quests[0]).toEqual([
    "forge",
    trSlug,
    trName,
  ]);
  const [back] = await db(
    request,
    `quest_translations?locale=eq.tr&slug=eq.${trSlug}&select=facts`,
  );
  expect(JSON.stringify(back?.facts)).not.toContain("P8");

  // Client validation: an empty required field never reaches the server.
  const saves = ops.length;
  await field("location").fill("");
  await tr.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    tr.getByRole("alert").filter({ hasText: "location" }),
  ).toBeVisible();
  expect(ops.length).toBe(saves);
  await page.reload();

  // Base settings: hide the quest, then show it again.
  await page
    .getByLabel("Status")
    .filter({ visible: true })
    .first()
    .selectOption("draft");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await toast(page, "Settings saved.");
  expect(
    (await publicData(request, "en")).quests.map((q) => q[0]),
  ).not.toContain("forge");
  expect((await publicData(request, "en")).loot).not.toContain("l1"); // its loot hides too
  await page
    .getByLabel("Status")
    .filter({ visible: true })
    .first()
    .selectOption("published");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await toast(page, "Settings saved.");
  expect((await publicData(request, "en")).quests[0]?.[0]).toBe("forge");
  expect((await publicData(request, "en")).loot).toContain("l1");
});

test("quest reorder and the server-side demo rule", async ({ request }) => {
  await page.goto("/admin/quests");
  // Seed order: forge, catapult, dna, …
  await page.getByRole("button", { name: "Move catapult up" }).click();
  await expect
    .poll(async () => (await publicData(request, "en")).quests[0]?.[0])
    .toBe("catapult");
  await page.getByRole("button", { name: "Move forge up" }).click();
  await expect
    .poll(async () => (await publicData(request, "en")).quests[0]?.[0])
    .toBe("forge");

  await openItem(
    page,
    page.getByRole("link", { name: "The Creative Factory", exact: true }),
  );
  await page.getByLabel("Demo").filter({ visible: true }).selectOption("dna");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await expect(
    page.locator('[data-toast="error"]').filter({ hasText: "does not fit" }),
  ).toBeVisible();
  const [q] = await db(request, "quests?key=eq.forge&select=demo_key");
  expect(q?.demo_key).toBe("forge");
  await page.reload();
});

test("posts: one language at a time (unpublish EN, publish it again)", async ({
  request,
}) => {
  const KEY = "ai-ad-localization-pipeline";
  await page.goto("/admin/posts");
  await openItem(page, page.getByRole("link", { name: /Translating the ad/ }));
  const en = column(page, "en");
  await expect(
    en.getByLabel("Preview").getByRole("heading").first(),
  ).toBeVisible();
  expect((await publicData(request, "en")).posts.map((p) => p[0])).toContain(
    KEY,
  );
  await en.getByRole("button", { name: "Unpublish and save" }).click();
  await toast(page, "English saved.");
  expect(
    (await publicData(request, "en")).posts.map((p) => p[0]),
  ).not.toContain(KEY);
  // Turkish is still out, so English lists it as missing.
  expect(
    (await publicData(request, "en")).postsMissing.map((p) => p.key),
  ).toContain(KEY);
  await en.getByRole("button", { name: "Publish now and save" }).click();
  await toast(page, "English saved.");
  expect((await publicData(request, "en")).posts.map((p) => p[0])).toContain(
    KEY,
  );
  expect((await publicData(request, "en")).postsMissing).toEqual([]);
});

test("blocks: Turkish falls back to English after a delete; English edits reach it", async ({
  request,
}) => {
  await page.goto("/admin/blocks");
  await openItem(page, page.getByRole("link", { name: /^notFound/ }));
  const en = column(page, "en");
  const tr = column(page, "tr");
  const enHeading = await en.getByLabel("Heading").inputValue();
  expect((await publicData(request, "tr")).notFound).toBe("404. Geçemezsin.");

  await tr.getByRole("button", { name: "Delete TR" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await toast(page, "Deleted.");
  expect((await publicData(request, "tr")).notFound).toBe(enHeading);

  await en.getByLabel("Heading").fill(`${enHeading} P8`);
  await en.getByRole("button", { name: "Save", exact: true }).click();
  await toast(page, "English saved.");
  expect((await publicData(request, "tr")).notFound).toBe(`${enHeading} P8`);
  await en.getByLabel("Heading").fill(enHeading);
  await en.getByRole("button", { name: "Save", exact: true }).click();
  await toast(page, "English saved.");

  await page.reload();
  await tr.getByRole("button", { name: "Start from English" }).click();
  await tr.getByLabel("Heading").fill("404. Geçemezsin.");
  await tr.getByRole("button", { name: "Save", exact: true }).click();
  await toast(page, "Turkish saved.");
  expect((await publicData(request, "tr")).notFound).toBe("404. Geçemezsin.");
  expect((await publicData(request, "en")).notFound).toBe(enHeading);
});

test("profile and loot rules", async ({ request }) => {
  await page.goto("/admin/profile");
  const intro = column(page, "en").getByLabel("Intro");
  const old = await intro.inputValue();
  await intro.fill(`${old} P8`);
  await column(page, "en")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await toast(page, "English saved.");
  expect((await publicData(request, "en")).profile).toBe(`${old} P8`);
  await intro.fill(old);
  await column(page, "en")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await toast(page, "English saved.");
  expect((await publicData(request, "en")).profile).toBe(old);

  await page.goto("/admin/loot");
  await openItem(
    page,
    page.getByRole("link", { name: "Hammer of the Endless Forge" }),
  );
  await page
    .getByLabel("Kind")
    .filter({ visible: true })
    .first()
    .selectOption("curio");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await expect(
    page
      .getByText("results come from quests or the door; curios from events")
      .first(),
  ).toBeVisible();
  await page.reload();
});

test("media: upload, list, public URL, delete; CV replace", async ({
  request,
}) => {
  await page.goto("/admin/media");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  await page
    .locator('input[type="file"][accept^="image"]')
    .filter({ visible: true })
    .setInputFiles({
      name: "P8 Cover.png",
      mimeType: "image/png",
      buffer: png,
    });
  await toast(page, /Uploaded p8-cover-[a-z0-9]{8}\.png/);
  const name =
    (await page
      .locator("main li p.font-mono")
      .filter({ visible: true })
      .first()
      .textContent()) ?? "";
  expect(name).toMatch(/^p8-cover-[a-z0-9]{8}\.png$/);
  const pub = await request.get(
    `${GATEWAY}/storage/v1/object/public/media/${name}`,
  );
  expect(pub.status()).toBe(200);

  await page
    .locator('input[type="file"][accept="application/pdf"]')
    .filter({ visible: true })
    .setInputFiles({
      name: "cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% p8 test\n"),
    });
  await toast(page, "CV replaced: cv.pdf");
  await expect(
    page.getByRole("link", { name: "Open the current CV" }),
  ).toBeVisible();
  expect(
    (
      await request.get(`${GATEWAY}/storage/v1/object/public/documents/cv.pdf`)
    ).status(),
  ).toBe(200);

  await page.getByRole("button", { name: "Delete" }).first().click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await toast(page, "Deleted.");
  expect(
    (
      await request.get(`${GATEWAY}/storage/v1/object/public/media/${name}`)
    ).status(),
  ).not.toBe(200);
});

test("unsaved changes guard on in-app links", async () => {
  await page.goto("/admin/links");
  await openItem(page, page.getByRole("link", { name: "Email", exact: true }));
  await column(page, "en").getByLabel("Label").fill("Email changed");
  let asked = "";
  page.once("dialog", (d) => {
    asked = d.message();
    void d.dismiss();
  });
  await page.getByRole("link", { name: "Dashboard" }).click();
  expect(asked).toContain("unsaved changes");
  await expect(page).toHaveURL(/\/admin\/links\//);
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("mobile width: no horizontal overflow", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    storageState: await page.context().storageState(),
  });
  const m = await ctx.newPage();
  watch(m);
  for (const path of [
    "/admin",
    "/admin/quests",
    "/admin/blocks/os.chrome",
    "/admin/media",
  ]) {
    await m.goto(path);
    await expect(m.locator("#admin-main")).toBeVisible();
    const [inner, scroll] = await m.evaluate(() => [
      window.innerWidth,
      document.documentElement.scrollWidth,
    ]);
    expect(scroll, path).toBeLessThanOrEqual(inner);
  }
  await m.goto("/admin/quests");
  await openItem(
    m,
    m.getByRole("link", { name: "The Creative Factory", exact: true }),
  );
  const [inner, scroll] = await m.evaluate(() => [
    window.innerWidth,
    document.documentElement.scrollWidth,
  ]);
  expect(scroll).toBeLessThanOrEqual(inner);
  await ctx.close();
});

test("an expired session cannot save: the action sends it to login", async ({
  request,
}) => {
  await page.goto("/admin/skills");
  await page.locator("main ol a").filter({ visible: true }).first().click();
  await page.context().clearCookies();
  await column(page, "en").getByLabel("Name").fill("Should never be saved");
  await column(page, "en")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(
    await db(request, "skill_translations?name=eq.Should%20never%20be%20saved"),
  ).toEqual([]);
});

test("the database refuses a non-admin JWT (RLS + RPC + storage)", async ({
  request,
}) => {
  const auth = {
    Authorization: `Bearer ${NON_ADMIN}`,
    "Content-Type": "application/json",
  };
  const insert = await request.post(`${GATEWAY}/rest/v1/skills`, {
    headers: auth,
    data: { key: "p8-intruder" },
  });
  expect(insert.status()).toBe(403);
  const update = await request.patch(
    `${GATEWAY}/rest/v1/skills?key=eq.agentic-ai`,
    {
      headers: { ...auth, Prefer: "return=representation" },
      data: { status: "draft" },
    },
  );
  expect(await update.json()).toEqual([]);
  const del = await request.delete(
    `${GATEWAY}/rest/v1/content_blocks?key=eq.love`,
    {
      headers: { ...auth, Prefer: "return=representation" },
    },
  );
  expect(await del.json()).toEqual([]);
  const ids = (await db(request, "skills?select=id&order=sort_order")).map(
    (r) => r.id,
  );
  const rpc = await request.post(`${GATEWAY}/rest/v1/rpc/reorder`, {
    headers: auth,
    data: { p_table: "skills", p_ids: ids.reverse() },
  });
  expect(rpc.status()).toBe(403);
  expect((await rpc.json()).message).toContain("admin only");
  const sign = await request.post(
    `${GATEWAY}/storage/v1/object/upload/sign/media/x.png`,
    { headers: auth },
  );
  expect(sign.ok()).toBe(false);
  // Nothing changed.
  expect(
    (await db(request, "skills?key=eq.agentic-ai&select=status"))[0]?.status,
  ).toBe("published");
  expect(
    await db(request, "content_blocks?key=eq.love&select=key"),
  ).toHaveLength(2);
  expect(await db(request, "skills?key=eq.p8-intruder")).toEqual([]);
});

test("the database refuses the admin account without its second factor", async ({
  request,
}) => {
  const auth = {
    Authorization: `Bearer ${ADMIN_AAL1}`,
    "Content-Type": "application/json",
  };
  const insert = await request.post(`${GATEWAY}/rest/v1/skills`, {
    headers: auth,
    data: { key: "p8-aal1" },
  });
  expect(insert.status()).toBe(403);
  const update = await request.patch(
    `${GATEWAY}/rest/v1/skills?key=eq.agentic-ai`,
    {
      headers: { ...auth, Prefer: "return=representation" },
      data: { status: "draft" },
    },
  );
  expect(await update.json()).toEqual([]);
  expect(await db(request, "skills?key=eq.p8-aal1")).toEqual([]);
});

test("no console errors or page exceptions", () => {
  // Known and harmless: once the session is gone, Next's segment prefetches
  // of the open page's links follow the layout's redirect to the login
  // page, which has no such segments (404 on /admin/login?_rsc=…). Only
  // in the expired-session test; everything else must be clean.
  const unexpected = errors.filter(
    (e) =>
      !(
        e.includes("/admin/login?_rsc=") &&
        e.endsWith(
          "(an expired session cannot save: the action sends it to login)",
        )
      ),
  );
  expect(unexpected).toEqual([]);
});
