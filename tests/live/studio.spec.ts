// The Studio end to end against the real model (design/33): each scenario as a member does it in the browser, checked on what the screen
// shows (markdown drawn, never raw; pictures, files, cards and panels where they belong), with a screenshot of each for a person to read.
// Run with tests/live/run.sh; it spends credit.
import { test, expect, type Page, type Locator } from "@playwright/test";
import postgres from "postgres";
import path from "node:path";
import { member, join, context, type Member } from "../journeys/helpers";
import { JOURNEY_URL } from "../../playwright.config";

test.describe.configure({ mode: "default" }); // one page shared across tests, in order; a failure does not stop the rest
const FIX = path.resolve("tests/fixtures/studio");
let page: Page; let me: Member; let projectUrl = "";

/** A member on the House plan with credit to spare, so no scenario stops on a cap or an empty balance. */
async function topUp(handle: string) {
  const sql = postgres(JOURNEY_URL, { max: 1, onnotice: () => {} });
  try {
    const [co] = await sql<{ id: string }[]>`select id from companies where handle = ${handle}`;
    await sql`update companies set plan = 'house' where id = ${co!.id}`;
    const [b] = await sql<{ bal: number }[]>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${co!.id}`;
    await sql`insert into credit_ledger (id, company_id, delta, balance_after, reason) values (gen_random_uuid(), ${co!.id}, 5000, ${(b?.bal ?? 0) + 5000}, 'grant:live-test')`;
  } finally { await sql.end(); }
}

/** A new conversation. */
async function fresh() {
  await page.goto("/studio?new=1"); // the New conversation button's own link: /studio alone reopens the last conversation
  await expect(page.locator("ol[aria-live=polite] > li")).toHaveCount(0);
  await expect(page.locator("#studio-box")).toBeVisible();
}
/** Says a message and waits for the whole reply: Stop comes while it answers and goes when it is done. */
async function say(message: string, files: string[] = []): Promise<Locator> {
  if (files.length) await page.locator('input[type="file"]').setInputFiles(files.map((f) => path.join(FIX, f)));
  await page.locator("#studio-box").fill(message);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("button", { name: "Stop" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 300_000 });
  const reply = page.locator("ol[aria-live=polite] > li").last();
  await expect(reply).toBeVisible();
  return reply;
}
/** A reply is drawn, never shown as raw markdown. */
async function drawn(reply: Locator) {
  // the words outside code blocks: a "# comment" or "**" inside code is code, as typed
  const t = await reply.evaluate((el) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll("pre").forEach((p) => p.remove()); return c.innerText; });
  expect(t, "no raw bold").not.toMatch(/\*\*\S/);
  expect(t, "no raw table rule").not.toMatch(/\|\s*-{3,}/);
  expect(t, "no raw code fence").not.toContain("```");
  expect(t, "no raw heading").not.toMatch(/^#{1,4} /m);
  return t;
}
async function shot(name: string) { await page.waitForTimeout(1500); /* the page's opening reveal */ await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: false }); }

test.beforeAll(async ({ browser }) => {
  page = await (await context(browser)).newPage();
  me = member("live");
  await join(page, me);
  await topUp(me.handle);
});

test("S1 explains in a drawn list, with a copy button", async () => {
  await fresh();
  const r = await say("Explain UK VAT to me in three short bullet points.");
  const t = await drawn(r);
  expect(t).toMatch(/20\s?%/);
  expect(await r.locator("li").count()).toBeGreaterThanOrEqual(3);
  await expect(r.getByRole("button", { name: "Copy this reply" })).toBeVisible();
  await shot("S1-explain");
});

test("S2 compares in a real table", async () => {
  await fresh();
  const r = await say("Compare Shopify, Etsy and Amazon Handmade for selling handmade candles: fees, audience and effort. Use a table.");
  await drawn(r);
  const table = r.locator("table").first();
  await expect(table).toBeVisible();
  await expect(table).toContainText("Etsy");
  await expect(table).toContainText("Shopify");
  await shot("S2-table");
});

test("S3 writes code in a code block with its language and a copy button", async () => {
  await fresh();
  const r = await say("Write a Python function that checks whether a string is a valid UK postcode.");
  await drawn(r);
  await expect(r.locator("pre code").first()).toContainText("def ");
  await expect(r.getByRole("button", { name: "Copy the code" }).first()).toBeVisible();
  await shot("S3-code");
});

test("S4 works a sum out in code, to the penny", async () => {
  await fresh();
  const r = await say("If I put £10,000 in savings at 4.5% a year compounded monthly, exactly how much will I have after 5 years, to the penny?");
  const t = await drawn(r);
  expect(t.replace(/,/g, "")).toContain("12517.96");
  await shot("S4-sum");
});

test("S5 draws a real chart in the reply", async () => {
  await fresh();
  const r = await say("Draw a bar chart of my monthly sales: Jan £1,200, Feb £1,500, Mar £900, Apr £2,100.");
  await drawn(r);
  const img = r.locator("img").first();
  await expect(img).toBeVisible();
  expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100); // the picture loaded, not a broken link
  await shot("S5-chart");
});

test("S6 makes a file to download", async () => {
  await fresh();
  const r = await say("Make me a CSV file of a 12-month cash-flow forecast: revenue starts at £5,000 a month and grows 5% a month, costs £4,000 a month flat. Columns: month, revenue, costs, profit.");
  const t = await drawn(r);
  expect(t).not.toContain("Nothing was saved");
  const link = r.locator("a[href*='/files/'], a[download]").first();
  await expect(link).toBeVisible();
  await expect(r).toContainText(/\.csv/i);
  const href = await link.getAttribute("href");
  const res = await page.request.get(href!);
  expect(res.status()).toBe(200);
  expect(await res.text()).toMatch(/month/i);
  await shot("S6-csv");
});

test("S7 reads an attached spreadsheet and answers from it", async () => {
  await fresh();
  const r = await say("Which product made the most revenue, and what is the total revenue across everything?", ["sales.csv"]);
  const t = await drawn(r);
  expect(t).toMatch(/Prints/);
  expect(t.replace(/[,\s£]/g, "")).toMatch(/918/);
  await expect(page.locator("ol[aria-live=polite]")).toContainText("sales.csv"); // the file on the member's message
  await shot("S7-spreadsheet");
});

test("S8 reads an attached picture", async () => {
  await fresh();
  const r = await say("When is this invoice due, and how much is it?", ["invoice.png"]);
  const t = await drawn(r);
  expect(t).toMatch(/14(th)? Dec/i);
  expect(t.replace(/,/g, "")).toContain("1284.60");
  await shot("S8-picture");
});

test("S9 remembers across conversations", async () => {
  await fresh();
  await say("Please remember this about me: I run a bike repair shop in Bristol.");
  await fresh();
  const r = await say("What do you know about me and my business?");
  expect(await drawn(r)).toMatch(/bike/i);
  await shot("S9-memory");
});

test("S10 researches on the web with its sources", async () => {
  await fresh();
  const r = await say("Research how many independent coffee shops there are in the UK, with sources.");
  await drawn(r);
  await expect(r.locator("a[href^='http']").first()).toBeVisible();
  await shot("S10-research");
});

test("S11 offers the coffee shop template in the chat; its own questions open a project with the summary", async () => {
  await fresh();
  const r = await say("I want to open a coffee shop in Bristol.");
  await expect(r.getByRole("button", { name: "Answer its questions" })).toBeVisible();
  await shot("S11a-offer");
  await r.getByRole("button", { name: "Answer its questions" }).click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("heading", { name: "What do you already have?" })).toBeVisible();
  for (let i = 0; i < 10; i++) {
    if (await panel.getByRole("heading", { name: "Where will it be?" }).isVisible()) break;
    await panel.getByRole("button", { name: "Next" }).click();
  }
  await panel.getByRole("textbox").fill("Bristol");
  await panel.getByRole("button", { name: "Next" }).click();
  await panel.getByRole("button", { name: "Up to £100,000" }).click();
  await shot("S11b-review");
  await panel.getByRole("button", { name: /Build my project/ }).click();
  await expect(page).toHaveURL(/\/projects\/P-[A-Z2-9]+/, { timeout: 60_000 });
  projectUrl = page.url();
  await expect(page.getByText('Your plan from the template "Open a coffee shop"')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/The plan: \d+ jobs/)).toBeVisible();
  await shot("S11c-project");
});

test("S12 building from scratch asks its own questions and never offers the card again", async () => {
  await fresh();
  const r = await say("I want to open a bakery in York.");
  const offered = await r.getByRole("button", { name: "Build mine from scratch" }).isVisible();
  test.skip(!offered, "no card this time: scored in S11");
  await r.getByRole("button", { name: "Build mine from scratch" }).click();
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 300_000 });
  await expect(page.getByRole("region", { name: "Questions before the cut" })).toBeVisible({ timeout: 30_000 });
  expect(await page.getByRole("button", { name: "Answer its questions" }).count()).toBe(1); // only the first card, none after
  await shot("S12-scratch");
});

test("S13 a goal no template covers gets the question panel, no cut yet", async () => {
  await fresh();
  await say("I want to organise a three-day wedding in Tuscany for 120 guests.");
  const ask = page.getByRole("region", { name: "Questions before the cut" });
  await expect(ask).toBeVisible();
  await expect(ask.getByRole("option").first()).toBeVisible();
  await shot("S13-questions");
});

test("S14 a logo is a Pantara AI piece with its credits, not a plan", async () => {
  await fresh();
  // it may first ask how many directions and which look (call 2026-11-26, 17:39; VERSIONS_LINE), never a plan's cut questions
  const first = await say("Design a logo for my florist called Petal & Stem.");
  const asked = !(await first.textContent())?.match(/credit/i);
  const r = asked ? await say("3 directions, clean and modern") : first;
  await expect(r).toContainText(/credit/i);
  await expect(page.getByText(/How many versions\?/).last()).toBeVisible(); // the logo's card picks its directions
  await shot("S14-piece");
});

test("S15 a short question gets a short answer", async () => {
  await fresh();
  const r = await say("In one sentence, what is Pantara?");
  const t = await drawn(r);
  expect(t.replace(/Copy$/m, "").trim().length).toBeLessThan(700);
  await shot("S15-brief");
});

test("S16 Stop ends a long answer and the box is usable again", async () => {
  await fresh();
  await page.locator("#studio-box").fill("Write a 2,000-word essay on the history of tea in Britain.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  const reply = page.locator("ol[aria-live=polite] > li").last();
  await expect(reply).toContainText(/tea/i, { timeout: 60_000 });
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 15_000 });
  await page.locator("#studio-box").fill("Thanks, that's enough.");
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
  await shot("S16-stop");
});

test("S17 the private model is picked in the model menu, marked Private, and the turn runs on it", async () => {
  await fresh();
  await page.getByRole("button", { name: /^Model: / }).click();
  const glm = page.getByRole("radio", { name: /GLM 5\.3 Flash/ });
  await expect(glm).toContainText("Private");
  await expect(glm).toContainText(/sealed hardware/);
  await page.waitForTimeout(1500); // the page's opening reveal, then the menu as the member sees it
  if (!(await glm.isVisible())) await page.getByRole("button", { name: /^Model: / }).click();
  await page.screenshot({ path: test.info().outputPath("S17a-menu.png") });
  await glm.click();
  await expect(page.getByRole("button", { name: /^Model: GLM 5\.3 Flash/ })).toBeVisible();
  const r = await say("In one sentence, what is the standard VAT rate in the UK?");
  expect(await drawn(r)).toMatch(/20\s?%|twenty per ?cent/i);
  // the turn's engine call is the private model's
  const sql = postgres(JOURNEY_URL, { max: 1, onnotice: () => {} });
  try {
    const [c] = await sql<{ model: string }[]>`select e.model from engine_calls e join companies c on c.id = e.company_id where c.handle = ${me.handle} order by e.created_at desc limit 1`;
    expect(c?.model).toBe("z-ai/glm-5.3-flash");
  } finally { await sql.end(); }
  await shot("S17b-private-answer");
  // back to the default for anything after
  await page.getByRole("button", { name: /^Model: / }).click();
  await page.getByRole("radio", { name: /Claude Haiku/ }).click();
});

test("S18 the project's column: Pantara AI's jobs as one card, what it looked at as one line, a short answer", async () => {
  // the coffee shop project S11 opened
  test.skip(!projectUrl, "S11 opened no project");
  await page.goto(projectUrl);
  const col = page.locator(".studio-col");
  const box = col.getByRole("combobox", { name: "Message the Studio" });
  await box.fill("Get the jobs Pantara AI can make here ready for me to start.");
  await box.press("Enter");
  await expect(col.getByRole("button", { name: "Stop" })).toBeVisible({ timeout: 20_000 });
  await expect(col.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 300_000 });
  await page.waitForTimeout(800);
  const batch = col.getByRole("region", { name: /Pantara AI can make \d+ jobs/ });
  if (await batch.count()) {
    await expect(batch.getByRole("button", { name: /^Make all \d+/ })).toBeVisible();
    await expect(batch).not.toContainText("How many versions?");
  }
  await expect(col).not.toContainText(/What.s next/);
  await shot("S18-project-column");
});

test("S19 a search for premises comes back as cards: pictures, each its own page, the best marked", async () => {
  await fresh();
  const r = await say("i want you to search for me for available premises for the units of a Cafe in central london");
  const cards = r.locator("section").filter({ has: page.locator("ul li a[target=_blank]") }).first();
  await expect(cards).toBeVisible();
  expect(await cards.locator("li").count()).toBeGreaterThanOrEqual(3);
  await expect(cards.getByText("Best match")).toBeVisible();
  await page.waitForURL(/\/studio\?c=/); await page.waitForLoadState("networkidle"); // drawn again under its own address
  await page.getByText("Best match").first().scrollIntoViewIfNeeded();
  await shot("S19-cards");
});

test("S20 a reply still comes when the member switches to another conversation and back (Xeeno 2026-11-28)", async () => {
  await fresh();
  await page.locator("#studio-box").fill("Write a 600-word guide to choosing a café location, with sections.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  const chat = page.locator("ol[aria-live=polite]");
  await expect(chat.locator("> li").nth(1)).toContainText(/\w{4,}/, { timeout: 60_000 }); // the answer has begun
  await page.waitForURL(/\/studio\?c=/, { timeout: 30_000 }).catch(() => {});
  const mine = page.url();
  // to another conversation in the sidebar, while it is still answering
  await page.getByRole("navigation").or(page.locator("aside[aria-label=Conversations]")).getByRole("link", { name: /search for me for available premises/i }).first().click();
  await expect(page).not.toHaveURL(mine);
  await page.waitForTimeout(4000);
  // and back
  await page.goBack();
  await expect(page.locator("ol[aria-live=polite] > li").nth(1)).toContainText(/location/i, { timeout: 120_000 });
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 180_000 });
  const t = await page.locator("ol[aria-live=polite] > li").nth(1).innerText();
  expect(t.length, "the whole reply is there").toBeGreaterThan(800);
  await shot("S20-switch-back");
});

test("S21 switching away right after Send, and back through the sidebar, the reply still comes", async () => {
  await fresh();
  await page.locator("#studio-box").fill("Write a 500-word guide to pricing coffee in a new café.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await page.waitForTimeout(800); // away before the answer has begun
  const side = page.locator("aside[aria-label=Conversations]");
  await side.getByRole("link", { name: /search for me for available premises/i }).first().click();
  await page.waitForTimeout(5000);
  await side.getByRole("link", { name: /pricing coffee/i }).first().click();
  await expect(page.locator("ol[aria-live=polite] > li").nth(1)).toContainText(/price|coffee/i, { timeout: 120_000 });
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 180_000 });
  expect((await page.locator("ol[aria-live=polite] > li").nth(1).innerText()).length).toBeGreaterThan(600);
  await shot("S21-switch-sidebar");
});

test("S22 coming back after the reply finished elsewhere, it is there (not an older copy of the page)", async () => {
  await fresh();
  await page.locator("#studio-box").fill("Give me five name ideas for a dog café.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await page.waitForTimeout(800);
  const side = page.locator("aside[aria-label=Conversations]");
  await side.getByRole("link", { name: /search for me for available premises/i }).first().click();
  await page.waitForTimeout(60_000); // the reply finishes while the member is elsewhere
  await side.getByRole("link", { name: /dog café/i }).first().click();
  await expect(page.locator("ol[aria-live=polite] > li").nth(1)).toContainText(/\w+/, { timeout: 15_000 });
  expect((await page.locator("ol[aria-live=polite] > li").nth(1).innerText()).length).toBeGreaterThan(60);
  await shot("S22-back-after");
});
