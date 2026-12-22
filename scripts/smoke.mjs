// An interface smoke test: a first visit offers the tutorial, its written turn
// plays and it can be skipped and started again; the pages open, a game starts, a turn plays, the
// panels and dialogs open — with no error on the page or in its console.
//
// Runs against a server that is already up with the offline game master,
// so it costs no plan:
//
//   npm run build && GOT_MOCK_AI=1 npm start
//   node scripts/smoke.mjs                 (SMOKE_URL, default http://127.0.0.1:3000)
//
// Needs Playwright with Chromium, which the project does not depend on:
// `npm i --no-save playwright && npx playwright install chromium` (CI does
// this in .github/workflows/smoke.yml). On failure it leaves a screenshot of
// the page in smoke-failure.png.

import { chromium } from "playwright";
import { requireMockAi } from "./ai-guard.mjs";

const BASE = (process.env.SMOKE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
await requireMockAi(BASE);
const SCENARIO = "2022";
const COUNTRY = "Ukraine";

const errors = [];
const browser = await chromium.launch(process.env.SMOKE_CHROMIUM ? { executablePath: process.env.SMOKE_CHROMIUM } : {});
// Wide enough (2xl) for the left panels and the right column to show together.
// A player's browser, not a headless one: the front page treats "HeadlessChrome" as a crawler and opens no tutorial for it
// (lib/tutorial.ts isBot), as search engines must see the page itself.
const userAgent = (await browser.newPage().then(async (p) => { const ua = await p.evaluate(() => navigator.userAgent); await p.close(); return ua; })).replace("HeadlessChrome", "Chrome");
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, userAgent });
page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()} ${m.location().url}`.trim());
});
// The smoke test never sends anonymous statistics (src/lib/telemetry).
page.on("request", (r) => {
  if (r.url().includes("/rest/v1/telemetry_events")) errors.push(`telemetry sent: ${r.url()}`);
});
page.setDefaultTimeout(30_000);

/** The independent steps that failed: each is told at the end, and the test exits red. */
const failures = [];

/**
 * One step. A failure ends the test; an `independent` step (it opens its own page and nothing after it needs it) is
 * noted instead and the next one starts on a blank page, so one run shows every fault.
 */
async function step(name, run, { independent = false } = {}) {
  try {
    await attempt(name, run);
  } catch (error) {
    if (!independent) throw error;
    failures.push(error.message);
    console.log(`FAILED ${error.message}`);
    await page.goto("about:blank").catch(() => undefined);
    await page.setViewportSize({ width: 1600, height: 900 });
    errors.length = 0;
  }
}

async function attempt(name, run) {
  const shot = failures.length ? `smoke-failure-${failures.length + 1}.png` : "smoke-failure.png";
  const started = Date.now();
  try {
    await run();
  } catch (error) {
    await page.screenshot({ path: shot }).catch(() => undefined);
    throw new Error(`${name}: ${error.message}`);
  }
  if (errors.length) {
    await page.screenshot({ path: shot }).catch(() => undefined);
    throw new Error(`${name}:\n${errors.join("\n")}`);
  }
  console.log(`ok  ${name} (${Date.now() - started} ms)`);
}

const button = (text) => page.locator("button:visible", { hasText: text });
const dialog = () => page.locator("[role=dialog]");
const mapDrawn = () => page.waitForFunction(() => document.querySelectorAll("svg[aria-label='World map'] path[data-region]").length > 1000, null, { timeout: 60_000 });

// English from the first page on, and anonymous statistics declined, so their question never
// covers the page (a build without Supabase, as in CI, does not ask at all). Nothing else is
// stored before the first visit: it is a new player's.
await page.addInitScript(() => {
  localStorage.setItem("got_locale", "en");
  localStorage.setItem("got_telemetry", "off");
});
const guide = (title) => page.locator("[role=dialog]", { hasText: title });

// The waiting screen, then the paper, which opens early and fills in while the turn is still worked out ("Still being written"), so a turn is
// over when the way back to the game shows. Four minutes: the slowest known turn takes 79 s on the owner's
// machine (CHANGELOG 1.0.9-beta, Known issues) and CI has fewer cores.
const TURN_MS = 240_000;
const backToGame = () => dialog().locator("button:visible", { hasText: "Back to the game" });
async function turnReport() {
  const started = Date.now();
  await dialog().getByText("Turn report").first().waitFor({ timeout: TURN_MS });
  await backToGame().waitFor({ timeout: TURN_MS });
  console.log(`    the turn: ${Date.now() - started} ms`);
}

/** The last turn's newspaper, opened from the chronicle: every article's text, page by page, without the typesetter's spaces and soft hyphens. */
async function chroniclePaper() {
  // The rail's tab closes its panel when it is pressed again.
  const tab = page.locator("[data-tour='tab-chronicle']").first();
  if ((await tab.getAttribute("aria-pressed")) !== "true") await tab.click();
  await button(/^The paper$/).first().click();
  const pages = dialog().locator("[role=region][aria-label=\"The paper's pages\"]");
  const total = Number((await dialog().getByText(/^Page \d+ of \d+$/).first().textContent()).match(/of (\d+)/)[1]);
  const articles = [];
  for (let n = 1; n <= total; n++) {
    await dialog().getByText(`Page ${n} of ${total}`, { exact: true }).waitFor();
    // The sheet being turned lies over the page until it is down.
    await pages.locator(":scope > div[aria-hidden]").waitFor({ state: "detached" });
    for (const text of await pages.locator(":scope > section article").allTextContents())
      articles.push(text.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim());
    if (n < total) await dialog().locator("footer button[aria-label='Next page']").click();
  }
  await backToGame().click();
  return articles;
}

try {
  await step("a first visit offers the tutorial, which opens as Ukraine, its guide on the briefing", async () => {
    await page.goto(`${BASE}/`);
    // A first visit is asked, not taken in (owner, 1 December – the offer in LobbyClient).
    await guide("New here?").locator("button", { hasText: /^Take the tutorial$/ }).click();
    await page.waitForURL(/\/play\//);
    await mapDrawn();
    await guide("You lead Ukraine").waitFor();
    await button(/^Begin$/).click();
    await guide("The map").waitFor();
    await button(/^Next$/).click();
  });

  await step("the tutorial's first order is offered, added, and its written turn plays", async () => {
    await guide("Your first order").waitFor();
    await button(/^Use this$/).click();
    await page.locator("[data-tour='orders-input'] textarea").first().waitFor();
    await button("Add order").click();
    await guide("End the turn").waitFor();
    await button(/^End turn$/).first().click();
    await turnReport();
    // The report is the country's paper, and its headline is the written turn's (tutorialRecorded.ts):
    // written in advance, no game master was asked.
    await dialog().getByText("Today in this issue").first().waitFor();
    await dialog().getByText(/Kyiv\s+holds\s+through\s+the\s+first\s+week/).filter({ visible: true }).first().waitFor();
    await guide("The report").waitFor();
    await backToGame().click();
    await guide("The front moved").waitFor();
  });

  await step("the tutorial is skipped to the front page, which then stays", async () => {
    await button(/^Skip tutorial$/).click();
    await page.waitForURL(`${BASE}/`);
    await page.locator("a[href^='/new/']").first().waitFor();
    await page.reload();
    await page.locator("a[href^='/new/']").first().waitFor();
    await page.waitForTimeout(1500);
    if (new URL(page.url()).pathname !== "/") throw new Error(`the front page went to ${page.url()}`);
  });

  await step("the tutorial starts again from the 2022 card", async () => {
    // The date cards are in the "New game" window of the front page's menu.
    await page.locator("button[data-menu-item]", { hasText: "New game" }).click();
    await page.locator("button[data-start='tutorial']").click();
    await page.locator("a[href='/new/2022/tutorial']").last().click();
    await page.waitForURL(/\/play\//);
    await mapDrawn();
    await guide("You lead Ukraine").waitFor();
    await button(/^Skip tutorial$/).click();
    await page.waitForURL(`${BASE}/`);
  });

  await step(`a new game as ${COUNTRY} in ${SCENARIO}`, async () => {
    await page.goto(`${BASE}/new/${SCENARIO}`);
    await mapDrawn();
    await button(new RegExp(`^${COUNTRY}`)).first().click();
    await button(`Start as ${COUNTRY}`).click();
    await page.waitForURL(/\/play\//);
    await mapDrawn();
  });

  await step("the first-run tour shows and can be skipped", async () => {
    // The tour's close button is an icon, named by its label.
    const skip = page.getByRole("button", { name: "Skip the tour" });
    await skip.click();
    await skip.waitFor({ state: "detached" });
  });

  await step("an order is written and the turn plays", async () => {
    await page.locator("textarea").first().fill("Hold the line and ask the allies for air defence");
    await button("Add order").click();
    await button(/^End turn$/).first().click();
    await turnReport();
    // The paper carries the stand-in's own front page (server/mock.ts paperFrontBody).
    await dialog().getByText(/The\s+government\s+spent\s+the\s+period\s+at\s+its\s+ordinary\s+work/).filter({ visible: true }).first().waitFor();
    await backToGame().click();
    // The turn's full text in the chronicle says it was the demo.
    await page.locator("[data-tour='tab-chronicle']").first().click();
    await button(/^Read it all$/i).first().click();
    await page.getByText("This is the demo").filter({ visible: true }).first().waitFor();
    await page.locator("[data-tour='tab-orders']").first().click();
  });

  // The rail's tabs, by their tour ids: the names wrap ("Domestic politics") and change with the language.
  for (const tab of ["chronicle", "cabinet", "politics", "foreign", "economy", "army", "science", "orders"]) {
    await step(`the ${tab} panel opens`, async () => {
      const button = page.locator(`[data-tour="tab-${tab}"]`).first();
      await button.click();
      await page.waitForFunction((id) => document.querySelector(`[data-tour="tab-${id}"]`)?.getAttribute("aria-pressed") === "true", tab);
    });
  }

  await step("a turn becomes a picture", async () => {
    await button(/^Chronicle$/).first().click();
    await button(/^Picture$/).first().click();
    await dialog().locator("button", { hasText: "Save PNG" }).and(page.locator(":enabled")).waitFor();
    await page.keyboard.press("Escape");
  });

  await step("the timelapse plays", async () => {
    await button(/^Timelapse$/).first().click();
    await dialog().locator("input[type=range]:enabled").waitFor();
    await dialog().locator("button[aria-label='Play']").click();
    // Playing, then back to the play button once the last turn is reached.
    await dialog().locator("button[aria-label='Pause']").waitFor();
    await dialog().locator("button[aria-label='Play']").waitFor();
    await page.keyboard.press("Escape");
  });

  await step("the world news opens, and an item opens on its story", async () => {
    await button(/^The world$/).first().click();
    // The offline game master reports one event abroad each turn, so there is always an item to open.
    await page.locator("li button[aria-expanded]").first().click();
    await page.locator("li ol li").first().waitFor();
    await button(/^Our chronicle$/).first().click();
  });

  // From here on the steps are independent.
  let lastGame = page.url();

  // The game master's own pages are part of the save: 1.0.9 once lost them on loading, and the engine printed a paper of
  // its own under the same headline. So the articles' text is compared, not the headline.
  await step("the played turn's paper reads the same after a reload", async () => {
    const before = await chroniclePaper();
    // The stand-in's own article (server/mock.ts paperFrontBody): without it there would be nothing to lose.
    if (!before.some((text) => text.includes("The government spent the period at its ordinary work")))
      throw new Error(`the game master's front article is not in the paper before the reload: ${JSON.stringify(before).slice(0, 400)}`);
    await page.reload();
    await mapDrawn();
    const after = await chroniclePaper();
    const at = Array.from({ length: Math.max(before.length, after.length) }, (_, i) => i).find((i) => before[i] !== after[i]);
    if (at !== undefined)
      throw new Error(`article ${at + 1} differs (${before.length} articles before, ${after.length} after)\n  before: ${before[at]?.slice(0, 200)}\n  after:  ${after[at]?.slice(0, 200)}`);
    console.log(`    the paper: ${before.length} articles, ${before.join("").length} characters`);
  }, { independent: true });

  // Every date starts with its first featured country and plays a turn.
  for (const date of ["1914", "1933", "1939", "1950", "1957", "1964", "1973", "1979", "1991", "1999", "2014", "2022"]) {
    await step(`a turn is played on ${date}`, async () => {
      await page.goto(`${BASE}/new/${date}`);
      await mapDrawn();
      await button(/^Start as /).first().click();
      await page.waitForURL(/\/play\//);
      lastGame = page.url();
      await mapDrawn();
      await button(/^End turn$/).first().click();
      await turnReport();
      await backToGame().click();
    }, { independent: true });
  }

  await step("the game opens on a phone", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(lastGame);
    await mapDrawn();
    await button(/^End turn$/).first().waitFor();
    await page.setViewportSize({ width: 1600, height: 900 });
  }, { independent: true });

  await step("a played game opens from the front page and plays on", async () => {
    await page.goto(`${BASE}/`);
    // The games the site ships (lib/played.ts) are on Load's shelf "Played games".
    await page.locator("button[data-menu-item]", { hasText: "Load" }).click();
    await page.getByText("Played games").first().waitFor();
    await button("24 November 2022").click();
    await button(/^Play$/).click();
    await page.waitForURL(/\/play\//);
    await mapDrawn();
    await page.locator("header").getByText("Unbroken").first().waitFor();
    await button(/^End turn$/).first().click();
    await turnReport();
    await backToGame().click();
  }, { independent: true });

  await step("the settings and about pages open", async () => {
    await page.goto(`${BASE}/settings`);
    await page.getByText("Sign in with ChatGPT").or(page.getByText("Offline mock")).first().waitFor();
    // The settings are tabs since 1.0.9 (MenuPanels.tsx); the statistics are on "Data".
    await page.getByRole("tab", { name: "Data" }).click();
    await page.getByText("Anonymous statistics").first().waitFor();
    await page.goto(`${BASE}/about`);
    await page.locator("main").first().waitFor();
  }, { independent: true });

  if (failures.length) throw new Error(`${failures.length} independent step(s):\n${failures.join("\n")}`);
  console.log("smoke test passed");
} catch (error) {
  console.error(`FAILED ${error.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
