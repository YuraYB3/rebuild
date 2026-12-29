// End-to-end checks in a real browser. Needs a running production build:
//   npm run build && npm start      then      npm run test:e2e
// BASE_URL    default http://localhost:3000
// CHROME_PATH default /usr/bin/google-chrome
// WITH_AUTH=1 also creates throwaway accounts. Use it only against a local Supabase without email confirmation.
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "tests/output";
mkdirSync(OUT, { recursive: true });
const only = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let failed = 0;

const ok = (value, what) => {
  if (!value) throw new Error(what);
};
const flows = [];
const flow = (name, fn, options) => void ((!only || name.includes(only)) && flows.push(() => run(name, fn, options)));
async function run(name, fn, options = {}) {
  const context = await browser.newContext({ baseURL: BASE, viewport: { width: 1280, height: 900 }, acceptDownloads: true, ...options });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const errors = [];
  const watch = (p) => {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && !/ERR_INTERNET_DISCONNECTED|Failed to fetch|400 \(/.test(m.text()) && errors.push(m.text()));
  };
  watch(page);
  try {
    await Promise.race([fn(page, context, watch), new Promise((_, no) => setTimeout(() => no(new Error("took longer than 90 s")), 90_000))]);
    ok(!errors.length, `browser errors: ${errors.join(" | ").slice(0, 600)}`);
    console.log(`pass  ${name}`);
  } catch (e) {
    failed++;
    await page.screenshot({ path: `${OUT}/${name.replace(/\W+/g, "-")}.png` }).catch(() => {});
    console.log(`FAIL  ${name}\n      ${e.message.split("\n").slice(0, 6).join("\n      ")}`);
  } finally {
    await context.close();
  }
}
const see = (page, text) => page.getByText(text, { exact: false }).first().waitFor();
const btn = (page, name) => page.getByRole("button", { name, exact: false }).first();

{
  flow("plan: complete, postpone, replace, change time", async (p) => {
    await p.goto("/");
    const rows = p.locator("ul.divide-y.rounded-lg > li");
    await rows.first().waitFor();
    const n = await rows.count();
    await btn(rows.nth(0), "Longer").click();
    await see(rows.nth(0), "30 min");
    await rows.nth(0).getByRole("button", { name: /Mark .* as done/ }).click();
    await see(p, "30 min");
    await btn(rows.nth(1), "More for").click();
    await p.getByRole("menuitem", { name: "Move to tomorrow" }).click();
    await see(p, "1 moved to tomorrow");
    ok((await rows.count()) === n - 1, "postponed item should leave the list");
    await btn(rows.nth(1), "More for").click();
    await p.getByRole("menuitem", { name: "Replace" }).click();
    const choice = p.getByRole("dialog").locator("button.w-full").first();
    const title = await choice.locator("span.flex-1").innerText();
    await choice.click();
    await rows.filter({ hasText: title }).waitFor();
    await p.reload();
    await see(p, "1 moved to tomorrow");
    await rows.filter({ hasText: title }).waitFor();
    ok(await p.locator('button[aria-pressed="true"][aria-label*="as not done"]').count() === 1, "completed item should persist");
  });
  flow("modes: low energy keeps things short", async (p) => {
    await p.goto("/planner");
    await p.getByRole("radio", { name: /Low energy/ }).click();
    await p.waitForTimeout(400);
    const mins = (await p.locator('[role=group][aria-label^="Duration"] span').allInnerTexts()).map(parseFloat);
    ok(mins.length > 1 && mins.every((m) => m <= 15), `minutes ${mins}`);
    await p.getByLabel("Add something of your own").fill("Read 10 pages");
    await p.getByRole("button", { name: "Add", exact: true }).click();
    await see(p, "Read 10 pages");
  });
  flow("session: start, finish, complete lesson, wall and analytics", async (p) => {
    await p.goto("/lesson/dart-event-loop");
    await btn(p, "Start session").click();
    await p.getByRole("timer").waitFor();
    await p.reload();
    await p.getByRole("timer").waitFor();
    await p.getByRole("button", { name: "Finish", exact: true }).click();
    await p.getByLabel("Minutes").fill("40");
    await btn(p, "Save session").click();
    await see(p, "40 min added");
    await see(p, "next check");
    await p.goto("/");
    await p.locator('svg[aria-label^="A wall of 4 bricks"]').waitFor();
    await p.goto("/analytics");
    await see(p, "All learning time");
    ok(/40 min/.test(await p.locator("dl").first().innerText()), "analytics total");
    await p.locator(".recharts-bar path, .recharts-bar rect").first().waitFor();
    await p.getByRole("tab", { name: "Achievements" }).click();
    await see(p, "First brick");
    await p.screenshot({ path: `${OUT}/achievements.png` });
  });
  flow("lesson: quiz, note, highlight, bookmark persist", async (p) => {
    await p.goto("/lesson/dart-isolates");
    await p.getByRole("heading", { name: "Check your understanding" }).waitFor();
    const qs = p.locator("section[aria-labelledby=quiz-title] ol > li");
    for (let i = 0; i < (await qs.count()); i++) await qs.nth(i).locator("button").first().click();
    await see(p, "Best so far");
    await btn(p, "Bookmark").click();
    await p.locator("aside textarea").fill("Isolates copy. **Exit** moves.");
    await p.waitForTimeout(900);
    const box = await p.locator(".reading p").first().boundingBox();
    await p.mouse.move(box.x + 2, box.y + 12);
    await p.mouse.down();
    await p.mouse.move(box.x + 300, box.y + 12, { steps: 5 });
    await p.mouse.up();
    await p.getByRole("button", { name: "Highlight", exact: true }).click();
    await p.waitForTimeout(300);
    await p.reload();
    await see(p, "Best so far");
    await see(p, "Bookmarked");
    ok((await p.locator("aside").last().innerText()).includes("An isolate is Dart") , "highlight listed");
    await p.goto("/library?tab=highlights");
    await see(p, "An isolate is Dart");
    await p.goto("/library?tab=bookmarks");
    await see(p, "Isolates and the cost");
  });
  flow("notes: write, tag, markdown, link, delete, undo", async (p) => {
    await p.goto("/library?tab=notes");
    await p.getByRole("button", { name: "New note" }).last().click();
    await p.getByLabel("Title", { exact: true }).fill("Isolate idea");
    await p.getByLabel("Note", { exact: true }).fill("See [[How notes work here]]\n\n- [ ] try it\n\n**bold**");
    await p.getByLabel("Add a tag").fill("dart");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(900);
    await p.getByRole("radio", { name: "Read" }).click();
    await p.locator("article strong", { hasText: "bold" }).waitFor();
    await p.locator("article input[type=checkbox]").click();
    await p.waitForTimeout(900);
    await p.reload();
    ok(await p.locator("article input[type=checkbox]").isChecked(), "task stays ticked");
    await see(p, "#dart");
    await p.locator("article").getByRole("link", { name: "How notes work here" }).click();
    await see(p, "Mentioned in");
    await btn(p, "Isolate idea").click();
    await p.getByRole("button", { name: "Delete note" }).click();
    await see(p, "Note deleted");
    await p.getByRole("button", { name: "Undo" }).click();
    await p.locator("li button", { hasText: "Isolate idea" }).waitFor();
  });
  flow("search: finds lessons and words with the keyboard", async (p) => {
    await p.goto("/");
    await see(p, "Today");
    await p.waitForTimeout(500);
    await p.keyboard.press("Control+k");
    await p.keyboard.type("isolates");
    await p.getByRole("option", { name: /cost of a message/ }).waitFor();
    await p.keyboard.press("Enter");
    await p.waitForURL(/\/lesson\//);
  });
  flow("review: words get a next date", async (p) => {
    await p.goto("/review?deck=vocab");
    await btn(p, "Show answer").waitFor();
    for (const key of ["3", "1", "4"]) {
      await p.keyboard.press("Space");
      await p.getByRole("button", { name: /Good/ }).waitFor();
      await p.keyboard.press(key);
      await btn(p, "Show answer").waitFor();
    }
    await see(p, "4 of 9");
    await p.goto("/english");
    await see(p, "3 in progress");
    await btn(p, "Add word").click();
    await p.getByLabel("Word or phrase").fill("to ship");
    await p.getByLabel("Definition").fill("to release");
    await p.getByRole("dialog").getByRole("button", { name: "Add word" }).click();
    await p.getByLabel("Find a word").fill("to ship");
    await p.locator("li", { hasText: "to release" }).waitFor();
  });
  flow("practice: speaking and writing", async (p) => {
    await p.goto("/english?tab=speaking");
    await p.locator("details summary").first().click();
    await btn(p, "Show a possible answer").click();
    await btn(p, "Next line").click();
    await p.goto("/english?tab=writing");
    await p.getByLabel("Your corrected sentence").fill("something");
    await p.getByRole("button", { name: "Check", exact: true }).click();
    await btn(p, "Next sentence").click();
    await btn(p, "Show natural versions").click();
    await p.getByLabel("Your text").fill("Hello team, short update from me.");
    await btn(p, "Save to notes").click();
    await p.waitForURL(/tab=notes/);
    await see(p, "short update from me");
  });
  flow("library: add, rate, filter, delete", async (p) => {
    await p.goto("/library");
    await p.getByRole("button", { name: "Add", exact: true }).click();
    const d = p.getByRole("dialog");
    await d.getByLabel("Title").fill("Test Book");
    await d.getByLabel("Author or creator").fill("Someone");
    await d.getByRole("button", { name: "4 of 5 stars" }).click();
    await d.getByRole("radio", { name: "Completed" }).click();
    await d.getByRole("button", { name: "Add", exact: true }).click();
    await p.getByLabel("Find in library").fill("Test Book");
    await p.reload();
    await p.locator("li", { hasText: "Test Book" }).locator('[aria-label="4 of 5 stars"]').waitFor();
    await p.locator("li button", { hasText: "Test Book" }).click();
    await p.getByRole("button", { name: "Delete" }).click();
    await see(p, "deleted");
  });
  flow("discover: random topic", async (p) => {
    await p.goto("/discover?random=1");
    await p.getByRole("dialog").waitFor();
    await p.getByRole("dialog").getByRole("link").first().click();
    await p.waitForURL(/\/lesson\//);
  });
  flow("settings: profile, theme, export and restore", async (p) => {
    await p.goto("/settings");
    await p.getByLabel("Name").fill("Tester");
    await p.waitForTimeout(900);
    await p.getByRole("radio", { name: "Light" }).click();
    ok(await p.evaluate(() => document.documentElement.classList.contains("light")), "light theme");
    const [file] = await Promise.all([p.waitForEvent("download"), btn(p, "Export everything").click()]);
    const path = await file.path();
    ok(JSON.parse(await readFile(path, "utf8")).tables.profile[0].name === "Tester", "export has the profile");
    await p.getByLabel("Name").fill("Changed");
    await p.waitForTimeout(900);
    await p.getByLabel("Backup file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: await readFile(path) });
    await p.getByRole("button", { name: "Replace" }).click();
    await see(p, "restored");
    await p.goto("/");
    await see(p, ", Tester");
  });
  flow("reflection persists", async (p) => {
    await p.goto("/");
    await p.getByRole("button", { name: "Good", exact: true }).click();
    await p.getByLabel("What did I learn today?").fill("Isolates copy.");
    await p.waitForTimeout(900);
    await p.goto("/analytics?tab=reflections");
    await see(p, "Isolates copy.");
    await see(p, "Felt good");
  });
  flow("offline: works without a connection", async (p, c) => {
    await p.goto("/");
    await p.evaluate(() => navigator.serviceWorker.ready.then((r) => r.active.state === "activated" || new Promise((res) => r.active.addEventListener("statechange", res, { once: true }))));
    await p.waitForTimeout(500);
    await p.goto("/lesson/dart-isolates");
    await see(p, "The border is the design");
    await c.setOffline(true);
    await p.reload();
    await see(p, "The border is the design");
    await p.locator("a[href='/library']").first().click();
    await p.getByRole("heading", { name: "Library" }).waitFor();
    await p.goto("/analytics");
    await see(p, "All learning time");
    await see(p, "Offline");
    await p.goto("/lesson/dart-event-loop");
    await see(p, "This page isn't on your device yet");
    await c.setOffline(false);
    await p.goto("/settings");
    await btn(p, "Download the whole library").click();
    await p.getByText("ready for offline use").waitFor({ timeout: 40000 });
    await c.setOffline(true);
    await p.goto("/lesson/dart-event-loop");
    await p.getByRole("heading", { level: 1 }).waitFor();
  });
  flow("installable: manifest and icons", async (p, c) => {
    await p.goto("/");
    const cdp = await c.newCDPSession(p);
    await p.evaluate(() => navigator.serviceWorker.ready);
    const { errors } = await cdp.send("Page.getAppManifest");
    ok(!errors.length, JSON.stringify(errors));
    const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
    // Test contexts are incognito, where installing is never offered.
    ok(installabilityErrors.every((e) => e.errorId === "in-incognito"), JSON.stringify(installabilityErrors));
  });
  flow("phone: every page fits", async (p) => {
    for (const u of ["/", "/learn", "/flutter", "/english", "/english?tab=speaking", "/english?tab=writing", "/psychology", "/discover", "/review", "/planner", "/library", "/library?tab=notes", "/analytics", "/analytics?tab=achievements", "/settings", "/auth", "/lesson/dart-isolates"]) {
      await p.goto(u);
      await p.waitForTimeout(350);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(over <= 0, `${u} is ${over}px too wide`);
    }
    await p.goto("/");
    await p.getByRole("button", { name: "More" }).last().click();
    await p.getByRole("link", { name: "Settings" }).last().click();
    await p.getByRole("heading", { name: "Settings" }).waitFor();
  }, { viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true });
}

{
  const main = (p) => p.locator("#main, main").first();
  const choice = (p) => main(p).locator("button[aria-disabled]");
  /** Answers every question with the first option until the result is there. */
  const answerAll = async (p, n) => {
    for (let i = 0; i < n; i++) {
      await choice(p).first().click();
      await main(p).getByRole("button", { name: i + 1 === n ? "See the result" : /^Next/ }).click();
    }
    await see(p, new RegExp(`\\d of ${n} right`));
  };

  flow("tests: Flutter and grammar", async (p) => {
    await p.goto("/flutter?tab=test");
    await btn(p, "Start the test").click();
    await answerAll(p, 10);
    await btn(p, "New test").click();
    await see(p, "1 of 10");
    await p.goto("/english?tab=games&game=grammar");
    await btn(p, "Start the test").click();
    await answerAll(p, 10);
  });

  flow("interview: question, answer, next, remembered", async (p) => {
    await p.goto("/flutter?tab=interview");
    const question = main(p).locator("h2").first();
    const first = await question.innerText();
    ok(!(await main(p).getByRole("button", { name: "I'd answer well" }).count()), "the answer is open too early");
    await btn(p, "Show answer").click();
    await see(p, "They may ask next");
    await btn(p, "I'd answer well").click();
    await btn(p, "Show answer").waitFor();
    ok((await question.innerText()) !== first, "the same question again");
    await see(p, /^1 of \d+ answered well/);
    await p.reload();
    await see(p, /^1 of \d+ answered well/);
  });

  flow("games: pairs, missing word, word order, listening", async (p) => {
    await p.goto("/english?tab=games");
    await btn(p, "Pairs").click();
    const free = (side) => main(p).locator("div.grid.gap-2").nth(side).locator("button:not([disabled])");
    await free(0).first().waitFor();
    for (let left = await free(0).count(); left > 0; left--) {
      for (let j = 0; (await free(0).count()) === left; j++) {
        ok(j < left, "no translation fits");
        if ((await free(0).first().getAttribute("aria-pressed")) !== "true") await free(0).first().click();
        await free(1).nth(j).click();
        await p.waitForTimeout(700);
        if (await main(p).getByText("All pairs in").count()) break;
      }
      if (await main(p).getByText("All pairs in").count()) break;
    }
    await see(p, "All pairs in");

    await p.goto("/english?tab=games&game=gaps");
    await choice(p).first().waitFor();
    await answerAll(p, Number((await main(p).getByText(/^1 of \d+$/).innerText()).split(" ")[2]));

    await p.goto("/english?tab=games&game=order");
    const n = Number((await main(p).getByText(/^1 of \d+$/).innerText()).split(" ")[2]);
    const words = p.getByRole("group", { name: "Words" }).locator("button");
    for (let i = 0; i < n; i++) {
      await words.first().waitFor();
      while (await words.count()) await words.first().click();
      await main(p).getByRole("button", { name: "Check" }).click();
      await main(p).getByRole("button", { name: i + 1 === n ? "See the result" : "Next sentence" }).click();
    }
    await see(p, /\d of \d+ right/);

    await p.goto("/english?tab=games&game=listen");
    await p.getByLabel("What you heard").fill("something else");
    await p.getByLabel("What you heard").press("Enter");
    await see(p, "Underlined words");
  });

  const PAGES = ["/", "/learn", "/flutter", "/flutter?tab=test", "/flutter?tab=interview", "/english", "/english?tab=speaking", "/english?tab=writing", "/english?tab=games", "/english?tab=games&game=order", "/psychology", "/discover", "/review", "/planner", "/library", "/library?tab=notes", "/analytics", "/analytics?tab=achievements", "/settings", "/auth", "/lesson/entropy", "/lesson/dart-isolates"];
  const ukrainian = async (p) => {
    for (const u of PAGES) {
      await p.goto(u);
      await p.waitForFunction(() => !document.documentElement.dataset.lang?.includes("pending") && document.documentElement.lang === "uk");
      await p.locator("h1").first().waitFor();
      await p.waitForTimeout(250);
      const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, title: document.title, h1: document.querySelector("h1").innerText }));
      ok(r.over <= 0, `${u} is ${r.over}px too wide`);
      if (u !== "/lesson/dart-isolates") ok(/[а-яіїє]/i.test(r.h1) && /[а-яіїє]/i.test(r.title.replace(/^(RE:BUILD|Flutter · RE:BUILD)$/, "а")), `${u} isn't translated: ${r.h1} / ${r.title}`);
    }
  };
  flow("ukrainian: every page on a phone", ukrainian, { locale: "uk-UA", viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true });
  flow("ukrainian: every page on a desktop", ukrainian, { locale: "uk-UA" });

  flow("ukrainian: lesson with quiz, switch, search, offline", async (p, c) => {
    await p.goto("/lesson/entropy");
    await p.getByRole("heading", { name: "Чому яйця не розбиваються назад" }).waitFor();
    await see(p, "Візьми нову колоду карт");
    await see(p, "Високу температуру");
    await p.goto("/settings");
    await p.getByText("English", { exact: true }).last().click();
    await p.getByRole("heading", { name: "Settings" }).waitFor();
    await p.goto("/lesson/entropy");
    await see(p, "Why eggs");
    await p.goto("/settings");
    await p.getByText("Українська", { exact: true }).last().click();
    await p.getByRole("heading", { name: "Налаштування" }).waitFor();
    await p.keyboard.press("Control+k");
    await p.keyboard.type("яйця");
    await see(p, "Чому яйця не розбиваються назад");
    await p.keyboard.press("Escape");
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.waitForTimeout(4000);
    await c.setOffline(true);
    await p.goto("/discover");
    await p.getByRole("heading", { level: 1 }).waitFor();
    ok(/[а-яіїє]/i.test(await p.locator("h1").first().innerText()), "offline page isn't Ukrainian");
  }, { locale: "uk-UA" });

  flow("account: a used confirmation link is explained", async (p) => {
    await p.goto("/auth?error=access_denied&error_code=otp_expired#error_code=otp_expired");
    await see(p, "Your email is probably confirmed already");
  });
}

if (process.env.WITH_AUTH) {
  flow("account: sync between devices, private to the owner", async (p, c, watch) => {
    const email = `test-${Date.now()}@example.com`;
    const password = "a-long-test-password-1";
    const device = async () => {
      const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1280, height: 900 } });
      ctx.setDefaultTimeout(8000);
      const page = await ctx.newPage();
      watch(page);
      return [page, ctx];
    };
    const auth = async (page, mode, mail) => {
      await page.goto("/auth");
      if (mode === "signup") await page.getByRole("button", { name: "Create an account" }).click();
      await page.getByLabel("Email").fill(mail);
      await page.getByLabel("Password").fill(password);
      await page.locator("form button[type=submit]").click();
      await page.waitForURL((u) => u.pathname === "/");
    };
    const synced = async (page) => {
      await page.goto("/settings");
      await btn(page, "Sync now").click();
      await page.locator("#sync").getByText("All changes are in the cloud").waitFor();
    };
    // Work done before the account exists moves into it.
    await p.goto("/settings");
    await p.getByLabel("Name").fill("Owner");
    await p.waitForTimeout(900);
    await auth(p, "signup", email);
    await see(p, ", Owner");
    await p.goto("/lesson/dart-isolates");
    await p.locator("aside textarea").fill("from device one");
    await btn(p, "Complete lesson").click();
    await see(p, "next check");
    await synced(p);

    const [b, bc] = await device();
    await auth(b, "signin", email);
    await see(b, ", Owner");
    await b.goto("/lesson/dart-isolates");
    await see(b, "next check");
    await b.waitForFunction(() => document.querySelector("aside textarea")?.value === "from device one");

    // Offline edit is sent later.
    await b.goto("/settings");
    await bc.setOffline(true);
    await b.getByLabel("Name").fill("Owner Two");
    await b.waitForTimeout(900);
    await b.locator("#sync").getByText(/Offline · \d+ waiting/).waitFor();
    await bc.setOffline(false);
    await b.locator("#sync").getByText("All changes are in the cloud").waitFor({ timeout: 10000 });
    await synced(p);
    await p.goto("/");
    await see(p, ", Owner Two");

    // Somebody else sees nothing of it.
    const [o, oc] = await device();
    await auth(o, "signup", `other-${Date.now()}@example.com`);
    await synced(o);
    const leaked = await o.evaluate(async () => {
      const open = () => new Promise((r) => { const q = indexedDB.open("rebuild"); q.onsuccess = () => r(q.result); });
      const idb = await open();
      return new Promise((r) => { const q = idb.transaction("lessonProgress").objectStore("lessonProgress").getAll(); q.onsuccess = () => r(q.result.length); });
    });
    ok(leaked === 0, "another account received progress");

    // Signing out empties the device.
    await p.goto("/settings");
    await btn(p, "Sign out").click();
    await p.getByRole("alertdialog").getByRole("button", { name: "Sign out" }).click();
    await see(p, "Sign in or create an account");
    await p.waitForFunction(() => document.querySelector("#name").value === "");
    await auth(p, "signin", email);
    await see(p, ", Owner Two");
    await Promise.all([bc.close(), oc.close()]);
  });
}

// A few at a time, so that a small machine keeps up.
await Promise.all(Array.from({ length: 4 }, async () => {
  while (flows.length) await flows.shift()();
}));
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
