/**
 * The terminal (P6, parity §14): shell and editor, slash palette, chips,
 * every command, pipes, the shows, the hidden commands (hackkaze, love,
 * speak friend) and their effects on the desktop. Runs on desktop and
 * mobile (390×844).
 */
import type { Page } from "@playwright/test";
import { expect, isMobile, ready, test } from "./helpers";

const input = (page: Page) => page.locator("#term-cmd");
const logP = (page: Page) => page.locator(".term-log > p");
const lastLine = (page: Page) => logP(page).last();
const counter = (page: Page) => page.locator(".strip .tools b");
/** Loot keys in the saved game. */
const lootKeys = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("kazeos:game");
    const s = raw ? (JSON.parse(raw) as { state?: { loot?: string[] } }) : {};
    return s.state?.loot ?? [];
  });

/** Saved progress before the page loads (P-DEC-03 storage). */
async function seed(page: Page, state: Record<string, unknown>) {
  await page.addInitScript((s) => {
    localStorage.setItem(
      "kazeos:game",
      JSON.stringify({ state: { tour: "declined", ...s }, version: 1 }),
    );
  }, state);
}

async function openTerminal(page: Page, path = "/en") {
  await page.goto(path);
  await ready(page);
  await page.locator(".strip .tools button").nth(3).click();
  await expect(input(page)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".term-log")).toContainText("KazeOS 2.0");
}

// The shows and the hidden commands are long by design.
test.beforeEach(() => test.setTimeout(90_000));

/** Types a command and waits until it has finished. */
async function run(page: Page, cmd: string, opts: { wait?: boolean } = {}) {
  await input(page).fill(cmd);
  await input(page).press("Enter");
  if (opts.wait !== false)
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 30_000,
    });
}

/** Ends a running show with a key (desktop) or a tap (mobile). */
async function stopShow(page: Page) {
  await page.waitForTimeout(300); // the first 250 ms do not count
  if (isMobile(page)) await page.locator(".show-stop").first().click();
  else await page.keyboard.press("x");
}

test.describe("shell and editor", () => {
  test("welcome, prompt, input attributes, completion and history (P-TERM-01…11)", async ({
    page,
  }) => {
    await openTerminal(page);
    const w = logP(page).first();
    await expect(w).toHaveText(
      "KazeOS 2.0, kernel: cat.\nType / for commands, or start with neofetch.",
    );
    await expect(page.locator(".frame")).toHaveAttribute(
      "aria-label",
      "Terminal",
    );
    await expect(page.locator(".term-in label")).toHaveText("kaze@kazeos ~ %");
    const i = input(page);
    for (const [k, v] of <Array<[string, string]>>[
      ["maxlength", "160"],
      ["enterkeyhint", "go"],
      ["autocapitalize", "off"],
      ["autocorrect", "off"],
      ["spellcheck", "false"],
      ["role", "combobox"],
      ["aria-controls", "term-pal"],
    ])
      await expect(i).toHaveAttribute(k, v);
    if (!isMobile(page)) await expect(i).toBeFocused();

    // ghost completion from command names, accepted with Tab
    await i.pressSequentially("neo");
    await expect(page.locator(".ed-ghost")).toHaveText("fetch");
    await i.press("Tab");
    await expect(i).toHaveValue("neofetch");
    await expect(page.locator(".ed-hl .y-cmd")).toHaveText("neofetch");
    await i.press("Enter");
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 30_000,
    });
    await expect(page.locator(".term-log p.in").last()).toHaveText(
      "kaze@kazeos ~ % neofetch",
    );

    // argument hints are shown but not accepted
    await i.fill("open ");
    await i.press("End");
    await expect(page.locator(".ed-ghost")).toHaveText("<quest>");

    // live highlighting
    await i.fill('/echo "hi" 42 -f x | zzz');
    await expect(page.locator(".ed-hl .y-op").first()).toHaveText("/");
    await expect(page.locator(".ed-hl .y-cmd")).toHaveText("echo");
    await expect(page.locator(".ed-hl .y-str")).toHaveText('"hi"');
    await expect(page.locator(".ed-hl .y-num")).toHaveText("42");
    await expect(page.locator(".ed-hl .y-flag")).toHaveText("-f");
    await expect(page.locator(".ed-hl .y-arg")).toHaveText("x");
    await expect(page.locator(".ed-hl .y-bad")).toHaveText("zzz");

    // history: arrows walk back, the draft comes back
    await run(page, "whoami");
    await i.fill("dra");
    await i.press("ArrowUp");
    await expect(i).toHaveValue("whoami");
    await i.press("ArrowUp");
    await expect(i).toHaveValue("neofetch");
    await i.press("ArrowDown");
    await i.press("ArrowDown");
    await expect(i).toHaveValue("dra");
    // history first in the ghost
    await i.fill("who");
    await expect(page.locator(".ed-ghost")).toHaveText("ami");

    // Ctrl+C prints the line with ^C; Ctrl+L clears
    await i.fill("half a thought");
    await i.press("Control+c");
    await expect(lastLine(page)).toHaveText("kaze@kazeos ~ % half a thought^C");
    await expect(i).toHaveValue("");
    await i.press("Control+l");
    await expect(logP(page)).toHaveCount(0);
  });

  test("help lists every category; clicking runs or fills (P-TCMD-06)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "help");
    const rows = page.locator(".term-log .hp");
    await expect(rows).toHaveCount(4);
    await expect(rows.locator("> span.hot")).toHaveText([
      "core",
      "art",
      "play",
      "secrets",
    ]);
    await expect(rows.nth(3)).toContainText("sudo rm -rf / vim");
    await expect(rows.nth(3)).not.toContainText("love");
    await expect(lastLine(page)).toHaveText(
      "Type / for the menu. Tab completes, arrows remember, pipes work: “fortune | albasay | lolcat”. 4 commands are missing from this list on purpose.",
    );
    await rows.locator("button", { hasText: /^open$/ }).click();
    await expect(input(page)).toHaveValue("open ");
    await input(page).fill("");
    await rows.locator("button", { hasText: /^whoami$/ }).click();
    await expect(lastLine(page)).toContainText(
      "Product Brain, Developer Hands.",
    );
  });

  test("the log and history survive closing the window and exit (P-TERM-05/07, P-TCMD-19)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "echo remember me");
    await run(page, "exit");
    await expect(page.locator(".frame")).toBeHidden();
    await page.locator(".strip .tools button").nth(3).click();
    await expect(page.locator(".term-log")).toContainText("remember me");
    await input(page).press("ArrowUp");
    await expect(input(page)).toHaveValue("exit");
    await run(page, "quit");
    await expect(page.locator(".frame")).toBeHidden();
  });

  test("a running command dims the input and ignores new ones (P-TERM-08)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "walk", { wait: false });
    await expect(page.locator(".term.busy")).toHaveCount(1);
    await expect(page.locator(".term-in")).toHaveCSS("opacity", "0.55");
    await input(page).fill("whoami");
    await input(page).press("Enter");
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 30_000,
    });
    await expect(page.locator(".term-log")).not.toContainText("You: a guest");
  });
});

test.describe("slash palette", () => {
  test("categories, teaser, filter, keys and ARIA (P-TERM-12…17)", async ({
    page,
  }) => {
    await openTerminal(page);
    const pal = page.locator("#term-pal");
    await page.locator(".term-keys [data-pal]").click();
    await expect(pal).toBeVisible();
    await expect(input(page)).toHaveValue("/");
    await expect(input(page)).toHaveAttribute("aria-expanded", "true");
    await expect(pal).toHaveAttribute("role", "listbox");
    const heads = pal.locator(".pal-h");
    await expect(heads).toHaveText([
      "core",
      "art",
      "play",
      "secrets 4 more, not listed",
    ]);
    const opts = pal.locator("[role=option]");
    // 38 from the prototype, plus `agent` and `tour`
    await expect(opts).toHaveCount(42);
    await expect(opts.first()).toHaveAttribute("aria-selected", "true");
    await expect(pal).not.toContainText("/love");
    await expect(pal).not.toContainText("/hackkaze");
    await expect(pal).not.toContainText("/speak friend");
    await expect(opts.nth(6)).toContainText("/open <quest>");
    await expect(opts.nth(6)).toContainText("Open a quest");

    // arrows move (and wrap); the input points at the selection
    const i = input(page);
    await i.press("ArrowDown");
    await expect(opts.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(i).toHaveAttribute("aria-activedescendant", "term-po-1");
    await i.press("ArrowUp");
    await i.press("ArrowUp");
    await expect(opts.last()).toHaveAttribute("aria-selected", "true");

    // filter: prefix, substring, description
    await i.fill("/pi");
    await expect(opts.first()).toContainText("/pipes");
    await expect(opts.first().locator("u")).toHaveText("pi");
    await i.fill("/plumb");
    await expect(opts).toHaveCount(1);
    await expect(opts.first()).toContainText("Plumbing as a screensaver");
    await i.fill("/zzzz");
    await expect(pal).toHaveText(
      "Nothing on the list by that name. Enter runs it anyway.",
    );
    // Esc closes only the palette
    await i.press("Escape");
    await expect(pal).toBeHidden();
    await expect(page.locator(".frame")).toBeVisible();

    // Tab completes without running; commands with an argument fill
    await i.fill("/wh");
    await expect(pal).toBeVisible();
    await i.press("Tab");
    await expect(i).toHaveValue("/whoami");
    await i.fill("/fig");
    await i.press("Enter");
    await expect(i).toHaveValue("/figlet ");
    await expect(pal).toBeHidden();
    // multi-word commands keep it open; Enter runs the exact match
    await i.fill("/feed a");
    await expect(pal).toBeVisible();
    await expect(opts).toHaveCount(1);
    await i.fill("/whoami");
    await i.press("Enter");
    await expect(page.locator(".term.busy")).toHaveCount(0);
    await expect(lastLine(page)).toContainText("Product Brain");
    // pipes and arguments close it
    await i.fill("/figlet a | lolcat");
    await expect(pal).toBeHidden();
    // click chooses
    await i.fill("/ab");
    await opts.first().click();
    await expect(lastLine(page)).toContainText("I’ve taught agents");
  });

  test("the chips run at once (P-TERM-18)", async ({ page }) => {
    await openTerminal(page);
    const chips = page.locator(".term-keys button");
    await expect(chips).toHaveText([
      "/",
      "neofetch",
      "donut",
      "figlet hi | lolcat",
      "sl",
      "matrix",
      "walk",
      "aquarium",
      "fire",
      "nyan",
      "albasay",
      "pipes",
      "fortune",
      "feed alba",
      "roll d20",
      "help",
    ]);
    await chips.filter({ hasText: /^fortune$/ }).click();
    await expect(page.locator(".term.busy")).toHaveCount(0);
    await expect(lastLine(page)).toHaveClass("hot");
  });
});

test.describe("commands", () => {
  test("core: whoami, about, ls, quests, lab, cv, contact, loot, date, echo (P-TCMD-07…18)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "whoami");
    await expect(lastLine(page)).toHaveText(
      "You: a guest with good taste.\nMe: Kadir Zeyrek (Kaze). Creative Technologist & MarTech AI Engineer.\nProduct Brain, Developer Hands. More",
    );
    await run(page, "cat about");
    await expect(lastLine(page)).toHaveText(
      "I’ve taught agents to write ads, read dashboards and launch campaigns. Writing this, I did myself. Mostly. More",
    );
    await run(page, "ls");
    await expect(lastLine(page)).toHaveText(
      "quests/  about  cv  contact  adforge*  loot/  sealed/  alba (in use)",
    );
    await expect(lastLine(page).locator("button")).toHaveCount(7);
    await run(page, "quests");
    await expect(lastLine(page)).toContainText(
      "forge    The Creative Factory. Thousands of AI creatives a month",
    );
    await expect(lastLine(page).locator("button")).toHaveCount(15);
    await run(page, "ls quests");
    await expect(lastLine(page).locator("button").first()).toHaveText("forge");
    await run(page, "lab");
    const posts = logP(page).nth(-2);
    await expect(posts.locator("a, button")).toHaveCount(15);
    await expect(posts).toContainText(
      "Translating the ad is the easy part: notes from a production localization line  7 min",
    );
    // the newest article first (the creative technology trends, 5 min)
    await expect(posts.locator(".dim").first()).toHaveText("5 min");
    await expect(posts).not.toContainText("draft");
    await expect(lastLine(page)).toHaveText("Go down to the lab");
    await run(page, "cv");
    await expect(lastLine(page)).toContainText("KADIR ZEYREK (KAZE)");
    await expect(lastLine(page)).toContainText(
      "Dec 2025 – now  Creative Technologist & MarTech AI Engineer, NativeMinds",
    );
    await expect(lastLine(page)).toContainText(
      "Stage           n8n × fal Meetup İzmir, Oct 2026",
    );
    await expect(lastLine(page).locator('a[href="/cv.pdf"]')).toHaveText(
      "cv.pdf",
    );
    await run(page, "contact");
    await expect(lastLine(page)).toContainText("Email:     hey@kazeai.dev");
    await expect(
      lastLine(page).locator('a[href="mailto:hey@kazeai.dev"]'),
    ).toBeVisible();
    await expect(
      lastLine(page).locator('a[href^="https://github.com"]'),
    ).toHaveAttribute("target", "_blank");
    await run(page, "loot");
    await expect(lastLine(page)).toHaveText("0 of 27 found. Open the bag");
    await run(page, "date");
    await expect(lastLine(page)).toHaveText(
      /^\w{3} \w{3} \d{2} \d{4} \d{2}:\d{2}:\d{2}\. Somewhere between breakfasts\.$/,
    );
    await run(page, 'echo "Hello there"');
    await expect(lastLine(page)).toHaveText("Hello there");
    await run(page, "fortune");
    await expect(lastLine(page)).toHaveClass("hot");
    await run(page, "clear");
    await expect(logP(page)).toHaveCount(0);
  });

  test("links in the output open windows (P-TCMD-09/10/12)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "ls");
    await lastLine(page).locator("button", { hasText: "about" }).click();
    await expect(page).toHaveURL(/\/en\/about$/);
    await page
      .locator(".frame .tab [role=tab]", { hasText: "Terminal" })
      .click();
    await run(page, "open watchtower");
    await expect(lastLine(page)).toHaveText("Opening watchtower…");
    await expect(page).toHaveURL(/\/en\/quests\/watchtower$/);
    await page
      .locator(".frame .tab [role=tab]", { hasText: "Terminal" })
      .click();
    await run(page, "cd nowhere");
    await expect(lastLine(page)).toHaveText(
      "cd: nowhere: you shall not pass. Try “quests”.",
    );
    await expect(lastLine(page)).toHaveClass("bad");
    await run(page, "open");
    await expect(lastLine(page)).toHaveText(
      "open: nothing: you shall not pass. Try “quests”.",
    );
    await run(page, "open mordor");
    await expect(
      page.locator(".frame .tab [role=tab]", { hasText: "progress.bar" }),
    ).toBeVisible();
  });

  test("small talk: cat, vim, q, alba, unknown, typos (P-TCMD-15/19/25/29/30/31)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "cat");
    await expect(lastLine(page)).toContainText("< You asked for a cat. >");
    await expect(lastLine(page)).toHaveClass("art hot");
    await run(page, "emacs");
    await expect(lastLine(page)).toHaveText(
      "We both know you would never get out. Type :q to practice.",
    );
    await run(page, "q");
    await expect(lastLine(page)).toHaveText(
      "Nothing is running. You are safe.",
    );
    await run(page, "alba");
    await expect(lastLine(page)).toHaveText("mrrp?");
    await run(page, "blah");
    await expect(lastLine(page)).toHaveText(
      "blah: command not found. Alba may have eaten it. Try help.",
    );
    await run(page, "s");
    await expect(lastLine(page)).toHaveText(
      "s: command not found. Alba may have eaten it. Try help.",
    );
    await run(page, "l x");
    await expect(lastLine(page)).toContainText("l: command not found");
    await lastLine(page).locator("button", { hasText: "help" }).click();
    await expect(page.locator(".term-log .hp")).toHaveCount(4);
  });

  test("art: neofetch, albasay, figlet, lolcat and pipes (P-TERM-19…22, 25, 26, 34, 35)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "neofetch");
    const neo = page.locator(".term-log .neo").last();
    await expect(neo.locator("pre .n-coat").first()).toBeAttached();
    await expect(neo.locator("pre")).toHaveAttribute("aria-hidden", "true");
    const vp = page.viewportSize();
    await expect(neo).toContainText(
      `Display: ${vp?.width}x${vp?.height}, some glow`,
    );
    await expect(neo).toContainText("Memory: 14 layers, 565 tags");
    await expect(neo.locator(".sw i")).toHaveCount(10);

    await run(page, "albasay Hello there");
    await expect(lastLine(page)).toContainText("< Hello there >");
    await expect(lastLine(page)).toContainText("(  o.o  )");
    await run(page, "figlet");
    await expect(logP(page).nth(-2)).toHaveText(
      "figlet needs a word. Using a good one.",
    );
    await expect(lastLine(page)).toHaveClass("art cy");
    await run(page, "figlet abcdefghijklmnopqrstuvwxyz");
    await expect(logP(page).nth(-2)).toHaveText(
      "Alba stopped reading after 24 letters.",
    );
    await run(page, "figlet €€");
    await expect(lastLine(page)).toHaveText(
      "Those letters are not in the box. Try plain ones.",
    );
    await run(page, "lolcat");
    await expect(lastLine(page)).toHaveClass("art bow");
    await run(page, "figlet hi | lolcat");
    await expect(lastLine(page)).toHaveClass("art bow");
    await expect(lastLine(page)).toHaveCSS("animation-name", "bow");
    await run(page, "fortune | albasay | lolcat");
    await expect(lastLine(page)).toHaveClass("art bow");
    await expect(lastLine(page)).toContainText("(  o.o  )");
    await run(page, "figlet hi | albasay");
    await expect(lastLine(page)).toContainText("█");
    await expect(lastLine(page)).toContainText("(  o.o  )");
    await run(page, "echo plain | lolcat");
    await expect(lastLine(page)).toHaveText("plain");
    await expect(lastLine(page)).toHaveClass("bow");
    await run(page, "walk | echo");
    await expect(lastLine(page)).toContainText(
      '62% — "One does not simply ship to prod."',
    );
    await run(page, "whoami | ls | neofetch | date | echo");
    await expect(lastLine(page)).toContainText("Somewhere between breakfasts.");
    await run(page, "help | lolcat");
    await expect(lastLine(page)).toHaveText(
      "That pipe does not fit: help is not a text command. Try “fortune | albasay | lolcat”.",
    );
    await run(page, "blah | lolcat");
    await expect(lastLine(page)).toHaveText(
      "blah: command not found, so the pipe is dry.",
    );
    await run(page, "lolcat | lolcat");
    await expect(lastLine(page)).toHaveText(
      "lolcat wants something to read. Try “figlet hi | lolcat”.",
    );
  });

  test("walk to Mordor in letters (P-TERM-33, P-MDR-13)", async ({ page }) => {
    await openTerminal(page);
    await run(page, "walk 40");
    const bar = page.locator(".term-log .md-line").last();
    await expect(bar.locator(".md-on")).toBeVisible();
    await expect(bar).toContainText(
      "40% — “Avoiding the mines. Entering the mines.”",
    );
    await expect(bar.locator(".md-hot")).toHaveCount(0);
    await run(page, "mordor");
    await expect(page.locator(".term-log .md-line").last()).toContainText(
      "100% — “Delivered. The ring is in, the build is green.”",
    );
    await expect(
      page.locator(".term-log .md-line .md-hot").last(),
    ).toBeAttached();
    await expect(lastLine(page)).toHaveText("There is a scenic route too.");
    await lastLine(page).locator("button").click();
    await expect(
      page.locator(".frame .tab [role=tab]", { hasText: "progress.bar" }),
    ).toBeVisible();
  });

  test("play: feed, pet, roll, toys, world, forge (P-TCMD-20…24, P-DICE-09, P-WORLD-12)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "feed alba");
    await expect(lastLine(page)).toHaveText(
      /^(Kibble away\. Look up\.|She is already eating\. Give her a second\.)$/,
    );
    await run(page, "pet alba");
    await expect(lastLine(page)).toHaveText("prrr");
    await run(page, "roll d20 7");
    await expect(logP(page).nth(-2)).toHaveText("A loaded die. Noted.");
    await expect(lastLine(page)).toHaveText(
      "d20 → 7. More than 25 n8n workflows run in production. They add up to over 450 nodes.",
    );
    await expect(lastLine(page)).toHaveClass("ok");
    await run(page, "yarn");
    await expect(lastLine(page)).toHaveText("Toy: yarn. Alba is interested.");
    await expect(page.locator(".toys button[aria-pressed=true]")).toHaveText(
      "Yarn",
    );
    await run(page, "nap");
    await expect(lastLine(page)).toHaveText("Quiet hours.");
    await expect(page.locator(".toys button[aria-pressed=true]")).toHaveText(
      "Nap",
    );
    await run(page, "laser");
    await expect(page.locator(".toys button[aria-pressed=true]")).toHaveText(
      "Laser",
    );
    await run(page, "wake");
    await expect(lastLine(page)).toHaveText(
      "The whole world is open. Close this window to look at it.",
    );
    await expect(page.locator(".world .pips i.on").first()).toBeAttached();
    await expect(page.locator(".f2 .room.lit")).toHaveCount(16, {
      timeout: 5000,
    });
    await run(page, "calm");
    await expect(lastLine(page)).toHaveText("Shh.");
    await expect(page.locator(".toys button[aria-pressed=true]")).toHaveText(
      "Nap",
    );
    await run(page, "forge");
    await expect(
      page.locator(".frame .tab [role=tab]", { hasText: "Ad Forge" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  test("roll d20 20 and 1 land on the crits (P-DICE-09)", async ({ page }) => {
    await openTerminal(page);
    await run(page, "roll 20 20");
    await expect(lastLine(page)).toHaveText("d20 → 20. Critical success!");
    await expect(lastLine(page)).toHaveClass("hot");
    await expect(counter(page)).toHaveText("1/27");
  });

  test("rude commands: sudo and rm -rf / (P-TCMD-26/27, P-HEAD-10)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "sudo make me a sandwich");
    await expect(logP(page).nth(-2)).toHaveText("Alba is the root user.");
    await expect(lastLine(page)).toHaveText(
      "She has reviewed your request and is now sitting on it.",
    );
    // Root Access, Revoked (the toast is too quick to catch under load)
    await expect(counter(page)).toHaveText("1/27");
    await expect.poll(() => lootKeys(page)).toContain("c5");
    await run(page, "rm -rf /", { wait: false });
    await expect(page.locator(".f1 .hero.quake")).toHaveCount(1, {
      timeout: 5000,
    });
    await expect(page.locator(".moon canvas.quake")).toHaveCount(1);
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 30_000,
    });
    const lines = await logP(page).allTextContents();
    expect(lines.slice(-6)).toEqual([
      "removed /usr/share/patience",
      "removed /etc/plans/2027",
      "removed /home/kaze/unfinished-side-projects",
      "removed /var/log/who-did-this",
      "rm: cannot remove ‘/alba’: device or resource is asleep",
      "Rolling back. Durable workflows, remember?",
    ]);
    await run(page, "rm nothing");
    await expect(lastLine(page)).toContainText("rm: command not found");
  });
});

test.describe("shows", () => {
  const SHOWS: Array<[string, string]> = [
    ["donut", "It was load-bearing."],
    ["fire", "Everything is fine. Alba enjoyed the warmth."],
    ["pipes", "No leaks. First time for everything."],
    ["aquarium", "Nobody was eaten. Alba would like that on record."],
    ["cmatrix", "There is no spoon. There is no bowl either."],
  ];
  test("each show takes over and any key or tap stops it (P-TERM-23/24, 29–32, 37)", async ({
    page,
  }) => {
    await openTerminal(page);
    for (const [cmd, bye] of SHOWS) {
      await run(page, cmd, { wait: false });
      const name = cmd === "cmatrix" ? "matrix" : cmd;
      const show = page.locator(`.show.fx-${name}`);
      await expect(show.locator("canvas")).toBeVisible();
      await expect(show).toHaveAttribute("role", "img");
      await expect(show).toHaveAttribute(
        "aria-label",
        `${name}, an animated ASCII drawing. Press any key to stop.`,
      );
      await expect(show.locator(".show-stop")).toHaveText(
        isMobile(page)
          ? `${name}tap to stop`
          : `${name}any key, q or Ctrl+C to stop`,
      );
      if (name === "matrix") {
        // B: the rain covers the whole desktop between the bars
        await expect(show).toHaveClass(/wide/);
        await expect(page.locator("body > .show.wide")).toHaveCount(1);
      }
      await stopShow(page);
      await expect(show).toHaveCount(0);
      await expect(page.locator(".term.busy")).toHaveCount(0);
      const lines = await logP(page).allTextContents();
      expect(lines.slice(-2)).toEqual(["^C", bye]);
    }
  });

  test("nyan counts its seconds; shows pipe into lolcat (P-TERM-20, 38)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "nyan", { wait: false });
    await expect(page.locator(".show.fx-nyan canvas")).toBeVisible();
    await page.waitForTimeout(1200);
    await stopShow(page);
    await expect(page.locator(".term.busy")).toHaveCount(0);
    await expect(lastLine(page)).toHaveText(
      /^Nyaned for \d+\.\d seconds\. A personal best\.$/,
    );
    await run(page, "donut | lolcat", { wait: false });
    await expect(page.locator(".show.fx-donut canvas")).toBeVisible();
    await stopShow(page);
    await expect(lastLine(page)).toHaveText("It was load-bearing.");
  });

  test("opening a window stops a show (decision: kept as designed)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "fire", { wait: false });
    await expect(page.locator(".show.fx-fire")).toBeVisible();
    await page.locator('[data-nav="cv"]').filter({ visible: true }).click();
    await expect(page.locator(".show.fx-fire")).toHaveCount(0);
    await expect(page).toHaveURL(/\/en\/cv$/);
  });

  test("sl: the wide train crosses the desktop and knocks the headline (P-TERM-27/28, P-TCMD-31, P-HEAD-08/09)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "l s", { wait: false });
    await expect(page.locator(".term-log")).toContainText("ls? No. Train.");
    const train = page.locator("body > .show.wide.fx-sl");
    await expect(train).toBeAttached();
    await expect(train.locator(".show-stop")).toHaveCount(0);
    await expect(train).toHaveCSS("pointer-events", "none");
    // the letters it reaches are kicked (transform while they fly)
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              [...document.querySelectorAll<HTMLElement>(".f1 .word")].filter(
                (l) => l.style.transform && l.style.transform !== "none",
              ).length,
          ),
        { timeout: 12_000 },
      )
      .toBeGreaterThan(0);
    await expect(train).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator(".term.busy")).toHaveCount(0);
    await expect(lastLine(page)).toHaveText(
      "You meant ls. The train did not care.",
    );
    // it ended by itself: no ^C
    await expect(logP(page).nth(-2)).not.toHaveText("^C");
  });
});

test.describe("secrets", () => {
  test("unlisted until found, still runnable; the palette counts them (P-TCMD-04, P-EGG-09)", async ({
    page,
  }) => {
    await seed(page, { loot: ["c6", "c7", "l10", "c9"] });
    await openTerminal(page);
    await page.locator(".term-keys [data-pal]").click();
    await expect(page.locator("#term-pal .pal-h").last()).toHaveText("secrets");
    await expect(page.locator("#term-pal")).toContainText("/love");
    await expect(page.locator("#term-pal")).toContainText("Sheet A-01");
    await expect(page.locator("#term-pal")).toContainText("/hackkaze");
    await expect(page.locator("#term-pal")).toContainText("/speak friend");
    await input(page).press("Escape");
    await run(page, "help");
    await expect(lastLine(page)).toContainText("You found every secret.");
  });

  test("speak friend / mellon open the sealed folder (P-TCMD-28, P-DOOR-05)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "speak hello");
    await expect(lastLine(page)).toHaveText("Speak what, exactly?");
    await run(page, "speak friend");
    await expect(page.locator(".term-log")).toContainText("The stone moves.");
    await expect(page.locator("#pane-friend h2")).toHaveText("Well met.");
    await page
      .locator(".frame .tab [role=tab]", { hasText: "Terminal" })
      .click();
    await run(page, "mellon");
    await expect(page.locator("#pane-friend h2")).toHaveText("Well met.");
  });

  test("speak friend grants Alba's Trust; an open door always holds it (D-02)", async ({
    page,
  }) => {
    await openTerminal(page);
    await run(page, "speak friend");
    await expect(page.locator("#pane-friend h2")).toHaveText("Well met.");
    await expect.poll(() => lootKeys(page)).toContain("l10");
    await expect(counter(page)).toHaveText("1/27");
  });

  test("a door opened before the grant existed still hands it out (D-02)", async ({
    page,
  }) => {
    // Saved by the old `speak friend`: the door is open, the loot missing.
    await seed(page, { door: true, loot: [] });
    await page.goto("/en/quests");
    await ready(page);
    await page.locator('[data-room="friend"] .enter').click();
    await expect(page.locator("#pane-friend h2")).toHaveText("Well met.");
    await expect(counter(page)).toHaveText("1/27");
    await expect.poll(() => lootKeys(page)).toContain("l10");
  });

  test("hackkaze: the whole simulation, ACCESS GRANTED and the badge (P-HACK-01…07)", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openTerminal(page);
    await run(page, "hackkaze 12", { wait: false });
    await expect(lastLine(page)).toHaveText(
      "SIMULATION. Every host, port and password below is made up.",
    );
    const s = page.locator(".show.hackers");
    await expect(s.locator(".show-stop")).toHaveText(
      isMobile(page) ? "hackkazetap to abort" : "hackkazeany key to abort",
    );
    const hk = s.locator(".hk");
    await expect(hk).toContainText("Initializing exploit…");
    await expect(hk).toContainText(
      "target: kaze@kazeos (fictional, like most targets)",
    );
    await expect(hk).toContainText("9999/tcp closed   litter box. do not scan");
    await expect(hk).toContainText("bypassing the purr-wall", {
      timeout: 8000,
    });
    await expect(hk).toContainText("walking to the mainframe", {
      timeout: 8000,
    });
    await expect(hk).toContainText("stealth check: d20 → 12", {
      timeout: 8000,
    });
    await expect(hk.locator(".slots i")).not.toHaveCount(0, { timeout: 8000 });
    await expect(hk).toContainText("(dummy. it opens nothing)", {
      timeout: 30_000,
    });
    await expect(hk.locator(".fig")).toContainText("█");
    await expect(s.locator(".paw svg")).toBeAttached({ timeout: 8000 });
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 20_000,
    });
    const lines = await logP(page).allTextContents();
    const at = lines.indexOf("d20 → 12. ACCESS GRANTED");
    expect(at).toBeGreaterThan(0);
    expect(lines[at + 1]).toBe(
      "…just kidding. You can’t hack Kaze. But you can say hi.",
    );
    expect(lines[at + 2]).toContain("< That was my keyboard. >");
    expect(lines[at + 3]).toContain("Email:");
    expect(lines[at + 4]).toBe("Open contact   Open the CV");
    await expect.poll(() => lootKeys(page)).toContain("c6"); // Root Access Badge
    await expect(page.locator(".hk")).toHaveCount(0);
  });

  test("hackkaze 1: Alba unplugs the router (P-HACK-08, P-HEAD-10)", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTerminal(page);
    await run(page, "hackkaze 1", { wait: false });
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 15_000,
    });
    const lines = await logP(page).allTextContents();
    expect(lines.slice(-3)).toEqual([
      "d20 → 1. Connection lost.",
      "ERROR: Alba unplugged the router.",
      "She needed the socket for her heated blanket. Try again",
    ]);
    await expect(page.locator(".f1 .hero.quake")).toHaveCount(1);
    await expect(counter(page)).toHaveText("0/27");
    await expect.poll(() => lootKeys(page)).not.toContain("c6");
    await lastLine(page).locator("button", { hasText: "Try again" }).click();
    await expect(
      page.locator(".term-log p", {
        hasText: "SIMULATION. Every host, port and password below is made up.",
      }),
    ).toHaveCount(2);
  });

  test("hack is an alias, and any key aborts (P-HACK-09)", async ({ page }) => {
    await openTerminal(page);
    await run(page, "hack", { wait: false });
    await expect(page.locator(".term-log")).toContainText("hack → hackkaze");
    await expect(page.locator(".show.hackers")).toBeVisible();
    await stopShow(page);
    await expect(page.locator(".term.busy")).toHaveCount(0);
    const lines = await logP(page).allTextContents();
    expect(lines.slice(-2)).toEqual([
      "^C",
      "Trace cleared. Nobody saw you. There is also a front door: contact.",
    ]);
    await lastLine(page).locator("button").click();
    await expect(page).toHaveURL(/\/en\/contact$/);
  });

  test("love: typed code, then the drawing; Alba sits on it (P-LOVE-01…11, P-ALBA-33)", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openTerminal(page);
    await run(page, "love", { wait: false });
    const s = page.locator(".show.love");
    await expect(s.locator(".show-stop")).toHaveText(
      isMobile(page)
        ? "lovetap to close the drawing"
        : "loveany key closes the drawing",
    );
    await expect(s.locator(".love-code")).toContainText(
      'const zehra = new Architect("Zehra");',
      { timeout: 8000 },
    );
    await expect(s.locator(".love-code")).toContainText(
      'kaze.marry(zehra, "2026-11-07");',
      { timeout: 8000 },
    );
    await expect(s).toHaveClass(/bp/, { timeout: 30_000 });
    const sheet = s.locator(".bp-sheet svg");
    await expect(sheet).toBeVisible();
    for (const t of [
      "PROJECT",
      "Home",
      "ARCHITECT",
      "Zehra",
      "ENGINEER",
      "Kaze",
      "DATE",
      "2026-11-07",
      "REV",
      "forever",
      "MAT: unconditional",
    ])
      await expect(
        sheet.locator("text", { hasText: t }).first(),
      ).toBeAttached();
    await expect(sheet.locator("text.inf")).toHaveText(["∞", "∞"]);
    // the crosshair traces the outline with live coordinates
    await expect(sheet.locator(".cross text")).toHaveText(/^\d+, \d+$/, {
      timeout: 6000,
    });
    // Alba takes the corner of the title block; the page Alba steps away
    await expect(sheet.locator("..").locator("canvas.sitter")).toBeAttached({
      timeout: 15_000,
    });
    await expect(page.locator("body.alba-moved")).toHaveCount(1);
    await expect(page.locator("#alba-layer")).toHaveCSS("opacity", "0");
    const days = await page.evaluate(() => {
      const d0 = new Date(2026, 10, 7);
      const n = new Date();
      const t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
      return Math.max(0, Math.round((+t - +d0) / 864e5));
    });
    await expect(sheet.locator("text.up")).toHaveText(
      `uptime: ${days} ${days === 1 ? "day" : "days"} together`,
      { timeout: 6000 },
    );
    await expect(s).toHaveAttribute(
      "aria-label",
      new RegExp(
        `Architect: Zehra\\. Engineer: Kaze\\. Date: 2026-11-07\\. Revision: forever\\. uptime: ${days} `,
      ),
    );
    if (isMobile(page)) {
      // the drawing takes the whole phone, minus the bars
      const box = await s.boundingBox();
      expect(box?.y).toBe(48);
      expect(box?.width).toBe(390);
    }
    await stopShow(page);
    await expect(s).toHaveCount(0);
    await expect(page.locator("body.alba-moved")).toHaveCount(0);
    await expect(lastLine(page)).toHaveText("// drawing saved. rev: forever");
    await expect.poll(() => lootKeys(page)).toContain("c7"); // Sheet A-01
  });

  test("love under reduced motion: the finished drawing at once (P-LOVE-12, P-RM-12)", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTerminal(page);
    await run(page, "love", { wait: false });
    const s = page.locator(".show.love");
    await expect(s).toHaveClass(/done/, { timeout: 5000 });
    await expect(s.locator("canvas.sitter")).toBeAttached();
    await expect(s.locator(".beat")).toHaveCSS("animation-name", "none");
    await stopShow(page);
    await expect(lastLine(page)).toHaveText("// drawing saved. rev: forever");
  });
});

test.describe("reduced motion and phones", () => {
  test("shows draw one still frame; no wide train (P-RM-09)", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTerminal(page);
    await run(page, "sl", { wait: false });
    const show = page.locator(".show.fx-sl");
    await expect(show).toBeVisible();
    await expect(show).not.toHaveClass(/wide/);
    await expect(page.locator(".term-view .show.fx-sl")).toHaveCount(1);
    await stopShow(page);
    await expect(lastLine(page)).toHaveText(
      "You meant ls. The train did not care.",
    );
    await run(page, "neofetch");
    await expect(page.locator(".term-log .neo .sw")).toBeAttached();
  });

  test("phones: 16px input, one-column palette, no overflow (P-MOB-09)", async ({
    page,
  }) => {
    test.skip(!isMobile(page), "phone layout");
    await openTerminal(page);
    await expect(input(page)).not.toBeFocused();
    await expect(input(page)).toHaveCSS("font-size", "16px");
    await page.locator(".term-keys [data-pal]").click();
    const opt = page.locator("#term-pal [role=option]").first();
    await expect
      .poll(async () => (await opt.boundingBox())?.height ?? 0)
      .toBeGreaterThanOrEqual(48);
    await input(page).press("Escape");
    for (const c of ["neofetch", "figlet kazeos", "cv", "quests", "help"])
      await run(page, c);
    const m = await page.evaluate(() => ({
      iw: innerWidth,
      sw: document.documentElement.scrollWidth,
    }));
    expect(m.sw).toBe(m.iw);
    // with the on-screen keyboard up (a short viewport) the line is still there
    await page.setViewportSize({ width: 390, height: 460 });
    await input(page).click();
    await expect(input(page)).toBeInViewport();
    await input(page).pressSequentially("whoami");
    await input(page).press("Enter");
    await expect(lastLine(page)).toContainText("Product Brain");
  });
});

test("Turkish: localized output, English command names", async ({ page }) => {
  await openTerminal(page, "/tr");
  await expect(logP(page).first()).toHaveText(
    "KazeOS 2.0, kernel: cat.\nKomutlar için / yaz ya da neofetch ile başla.",
  );
  await run(page, "help");
  await expect(page.locator(".term-log .hp > span.hot")).toHaveText([
    "temel",
    "sanat",
    "oyun",
    "sırlar",
  ]);
  await expect(page.locator(".term-log .hp").first()).toContainText("whoami");
  await run(page, "loot");
  await expect(lastLine(page)).toHaveText(
    "27 parçadan 0 tanesi bulundu. Çantayı aç",
  );
  await run(page, "date");
  await expect(lastLine(page)).toContainText("İki kahvaltı arası bir yer.");
  await run(page, "speak dost");
  await expect(page.locator(".term-log")).toContainText("Taş kıpırdıyor.");
});
