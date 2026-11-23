// Every screen: keyboard reachable, readable by a screen reader (axe, serious and critical), and a phone width with no sideways scroll (SPEC §Every screen · 1, 2).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lastCode } from "./db";
import { member, join, context, signIn } from "./helpers";
import { OPERATOR } from "./fixtures";

const PUBLIC = ["/welcome", "/market", "/directory", "/promises", "/help", "/enter", "/join"];
const MEMBER = ["/", "/market", "/work", "/inbox", "/wire", "/wire?lens=trending", "/trust", "/start", "/settings", "/money", "/money/held", "/money/pending", "/network", "/projects", "/studio", "/assistant", "/prices", "/societies", "/premium", "/directory", "/notifications", "/race", "/seo", "/seo/site", "/search?q=index", "/jobs/new"];

async function axe(page: import("@playwright/test").Page, path: string) {
  // judge the screen as it settles, not mid-entrance: a fade (the /start wizard's 420ms rise) read half-way through fails contrast that the
  // settled screen passes. Endless animations (loaders) are left running, so this never waits forever. Scroll-driven ones (.scroll-rise,
  // the Market feed's .feed-3d pass) end only when the reader scrolls a card through the screen, so a card below the fold was waited on
  // for ever, and judged mid-pass it reads dimmer than anyone sees it: they are cancelled, and each card is judged as it reads in the
  // middle of the screen (2026-11-23).
  await page.evaluate(() => { for (const x of document.getAnimations()) if (!(x.timeline instanceof DocumentTimeline)) x.cancel(); });
  // and an entrance is given 3s at most: a library animation that waits on something the sweep never does (a hover, a scroll) never holds it
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((x) => x.effect?.getTiming().iterations !== Infinity).map((x) => x.finished.catch(() => null))), new Promise((r) => setTimeout(r, 3000))]));
  // a sliding chip wears its fill once the slide lands (ActiveSlide, 320ms after hydration): read it then, not before
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>('a.isolate[aria-current="true"]')].every((a) => a.style.backgroundColor), null, { timeout: 5000 }).catch(() => {});
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${path}: ${v.id} (${v.nodes.length}) — ${v.help} at ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), path).toEqual([]);
}

test("signed-out screens pass axe and work at 390px", async ({ browser }) => {
  // @spec §Every screen · 1, 2
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  for (const p of PUBLIC) {
    await page.goto(p);
    await axe(page, p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} scrolls sideways at 390px`).toBeLessThanOrEqual(390);
  }
  await ctx.close();
});

test("member screens pass axe at desktop and at 390px; the market's first control is reachable by keyboard", async ({ browser }) => {
  // @spec §Every screen · 1, 2, 4
  test.setTimeout(120_000); // 25 screens under axe, then each again at 390px: it ran at 59.7s of the default 60
  const m = member("screens");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await join(page, m);
  for (const p of MEMBER) {
    await page.goto(p);
    await axe(page, p);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/"); // on a phone, every other door is behind More (SPEC §Every screen · 1)
  await expect(page.getByRole("link", { name: "Money", exact: true }) /* the menu link; Home's places grid names it with its line */).toBeHidden();
  await page.locator("summary", { hasText: "More" }).click();
  for (const name of ["Help", "Terms", "Notifications", "Search"]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  // a new member's Money and Business analytics (/seo, named from the guide) are in the sheet too, not open yet, each saying how it opens (search/unlock)
  await expect(page.locator("details[data-menu]").getByText("Opens when money first moves: when a job of yours is taken.")).toBeVisible(); // in the sheet: Home's map of places says it too
  for (const name of ["Money", "Business analytics"]) await expect(page.locator("details[data-menu] [class*='rounded-[14px]']", { hasText: name }).first()).toBeVisible();
  for (const p of MEMBER) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} scrolls sideways at 390px`).toBeLessThanOrEqual(390);
  }
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/market");
  for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => document.activeElement?.tagName);
  expect(["A", "BUTTON", "INPUT", "SELECT"]).toContain(focused);
  await ctx.close();
});

test("market filters select without moving the viewport (QA row 10)", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 500 } });
  const page = await ctx.newPage();
  await page.goto("/market");
  // one row of menus (prototype · FilterBar): the order is a chip that opens its own options
  const sort = page.locator("summary", { hasText: "Newest" });
  await sort.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await sort.click();
  await page.getByRole("link", { name: "Highest paid", exact: true }).click();
  await expect(page).toHaveURL(/\/market\?sort=price_desc$/);
  await expect(page.locator("details[data-menu][open]")).toHaveCount(0); // the menu shut as its option was chosen
  await page.locator("summary", { hasText: "Highest paid" }).click();
  await expect(page.getByRole("link", { name: "Highest paid", exact: true })).toHaveAttribute("aria-current", "true");
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await ctx.close();
});

test("a fresh member sees a meaningful empty state on every list, and the keyboard alone opens a job", async ({ browser }) => {
  // @spec §Every screen · 2, 3; §The platform underneath · 1
  const m = member("empty");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await join(page, m);
  for (const p of ["/work", "/inbox", "/inbox/requests", "/projects", "/network", "/money", "/notifications", "/market/saved"]) {
    await page.goto(p);
    const empty = page.locator("[data-empty]").first();
    await expect(empty, `${p} shows no empty state`).toBeVisible();
    await expect(empty.getByRole("heading")).toBeVisible();
  }
  // keyboard only: post a job, then from the market reach it with Tab and Enter
  await page.goto("/jobs/new");
  await page.locator('input[name="title"]').fill("Keyboard job");
  await page.locator('select[name="fieldId"]').selectOption("PR");
  await page.locator('input[name="price"]').fill("100");
  await page.getByPlaceholder("Criterion 1").fill("Delivered as described"); // a job posts with what done means (gap P1-12)
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(page).toHaveURL(/\/jobs\/J-PR/);
  const code = page.url().split("/").pop()!;
  await page.goto("/market");
  await expect(page.locator(`a[href="/jobs/${code}"]`).first()).toBeVisible(); // the list streams in behind its skeleton
  await page.keyboard.press("Tab");
  for (let i = 0; i < 60; i++) {
    const href = await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute("href"));
    if (href === `/jobs/${code}`) break;
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/jobs/${code}$`));
  await ctx.close();
});

test("a stranger sent to sign in lands where they were going after joining and confirming", async ({ browser }) => {
  // @spec §Signed out · 6, 7, U5
  const m = member("to");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.goto("/verify?to=/market"); // signed out: the sign-in page keeps both the confirm step and where they were going
  await expect(page).toHaveURL(/\/enter\?to=%2Fverify%3Fto%3D%252Fmarket/);
  await expect(page.getByText(/Sign in to open Market;/)).toBeVisible(); // named by its real destination, not the confirm step, in words
  await page.goto("/enter?to=/market");
  await expect(page.getByText(/Sign in to open Market/)).toBeVisible();
  await page.getByText("Not a member yet?").getByRole("link", { name: "Join" }).click(); // the page link carries ?to; the top bar pill does not know it
  await expect(page).toHaveURL(/\/join\?to=%2Fmarket/);
  await page.getByLabel("Your name").fill(`${m.company} Person`);
  await page.getByLabel("Username").fill(m.handle);
  await page.getByLabel("Email").fill(m.email);
  await page.getByLabel("Password").fill(m.password);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).toHaveURL(/\/verify\?to=%2Fmarket/);
  await page.getByLabel(/code/i).fill(await lastCode(m.email));
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL(/\/market$/);
  await ctx.close();
});

const OPS = ["/ops", "/ops/faults", "/ops/checks", "/ops/tickets", "/ops/reports", "/ops/money", "/ops/members", "/ops/invites", "/ops/audit", "/ops/settings", "/ops/platform"];

test("operator screens pass axe and work at 390px", async ({ browser }) => {
  // @spec §Every screen · 1, 2 (the operator's pages are screens too)
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await signIn(page, OPERATOR.email, OPERATOR.password);
  for (const p of OPS) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    await axe(page, p);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of OPS) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} scrolls sideways at 390px`).toBeLessThanOrEqual(390);
  }
  await ctx.close();
});
