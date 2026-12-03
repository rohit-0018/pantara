// Every screen: keyboard reachable, readable by a screen reader (axe, serious and critical), and a phone width with no sideways scroll (SPEC §Every screen · 1, 2).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lastCode } from "./db";
import { member, join, context, signIn, settleForAxe } from "./helpers";
import { OPERATOR } from "./fixtures";

const PUBLIC = ["/welcome", "/market", "/directory", "/promises", "/help", "/enter", "/join"];
const MEMBER = ["/", "/market", "/work", "/inbox", "/wire", "/wire?lens=trending", "/trust", "/start", "/settings", "/money", "/money/held", "/money/pending", "/network", "/projects", "/studio", "/assistant", "/prices", "/societies", "/premium", "/directory", "/notifications", "/race", "/seo", "/seo/site", "/search?q=index", "/jobs/new"];

async function axe(page: import("@playwright/test").Page, path: string) {
  // judge the screen as it settles, not mid-entrance (a page's rise, the /start wizard's 420ms rise, the Market feed's pass): helpers.settleForAxe
  await settleForAxe(page);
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

// One member, many tests: one test ran all 26 screens under axe, then each again at 390px, and on CI (about 4.5 s a screen under axe) it
// ran out of its 120 s before the phone pass began; the teardown then aborted whichever page.goto was in flight (net::ERR_ABORTED at /work,
// main CI 2026-12-01..03). Each part now has its own budget, signed in as the same member.
test.describe("member screens", () => {
  let state: Awaited<ReturnType<import("@playwright/test").BrowserContext["storageState"]>>;
  test.beforeAll(async ({ browser }) => {
    const ctx = await context(browser);
    await join(await ctx.newPage(), member("screens"));
    state = await ctx.storageState();
    await ctx.close();
  });
  const signedIn = async (browser: import("@playwright/test").Browser) => {
    const ctx = await context(browser);
    await ctx.addCookies(state.cookies);
    return ctx;
  };

  const CHUNK = 9;
  for (let i = 0; i < MEMBER.length; i += CHUNK) {
    const part = MEMBER.slice(i, i + CHUNK);
    test(`pass axe at desktop: ${part[0]} … ${part[part.length - 1]}`, async ({ browser }) => {
      // @spec §Every screen · 1, 2
      test.setTimeout(90_000);
      const ctx = await signedIn(browser);
      const page = await ctx.newPage();
      for (const p of part) {
        await page.goto(p);
        await axe(page, p);
      }
      await ctx.close();
    });
  }

  test("work at 390px: every other door behind More, no screen scrolls sideways", async ({ browser }) => {
    // @spec §Every screen · 1, 2
    test.setTimeout(90_000);
    const ctx = await signedIn(browser);
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/"); // on a phone, every other door is behind More (SPEC §Every screen · 1)
    await expect(page.getByRole("link", { name: "Money", exact: true }) /* the menu link; Home's places grid names it with its line */).toBeHidden();
    await page.locator("summary", { hasText: "More" }).click();
    for (const name of ["Help", "Terms", "Notifications", "Search"]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    // a new member's Money and Business analytics (/seo, named from the guide) are in the sheet too, not open yet, each saying how it opens (search/unlock)
    await expect(page.locator("details[data-menu]").getByText("Opens when money first moves: when a job of yours is taken.")).toBeVisible(); // in the sheet: Home's map of places says it too
    for (const name of ["Money", "Capital"]) await expect(page.locator("details[data-menu] [class*='rounded-[14px]']", { hasText: name }).first()).toBeVisible();
    for (const p of MEMBER) {
      await page.goto(p);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} scrolls sideways at 390px`).toBeLessThanOrEqual(390);
    }
    await ctx.close();
  });

  test("the market's first control is reachable by keyboard", async ({ browser }) => {
    // @spec §Every screen · 4
    const ctx = await signedIn(browser);
    const page = await ctx.newPage();
    await page.goto("/market");
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(["A", "BUTTON", "INPUT", "SELECT"]).toContain(focused);
    await ctx.close();
  });
});

test("market filters select without moving the viewport (QA row 10)", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 500 } });
  const page = await ctx.newPage();
  await page.goto("/market");
  // the page settled first: on CI the feed's rise was still landing when the place was read, so the browser's scroll anchoring moved
  // scrollY under the test (209 then 360, main CI 2026-12-03) with nothing jumping on screen
  await settleForAxe(page);
  // one row of menus (prototype · FilterBar): the order is a chip that opens its own options
  const sort = page.locator("summary", { hasText: "Newest" });
  await sort.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  // what a person sees: the chip stays where it was on the screen (the page neither jumped to the top nor scrolled)
  const top = async (label: string) => (await page.locator("summary", { hasText: label }).boundingBox())!.y;
  const onScreen = await top("Newest");
  await sort.click();
  await page.getByRole("link", { name: "Highest paid", exact: true }).click();
  await expect(page).toHaveURL(/\/market\?sort=price_desc$/);
  await expect(page.locator("details[data-menu][open]")).toHaveCount(0); // the menu shut as its option was chosen
  await settleForAxe(page);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0); // not sent back to the top
  expect(Math.abs((await top("Highest paid")) - onScreen)).toBeLessThanOrEqual(2);
  await page.locator("summary", { hasText: "Highest paid" }).click();
  await expect(page.getByRole("link", { name: "Highest paid", exact: true })).toHaveAttribute("aria-current", "true");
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

// two tests, each with its own budget: together the 11 pages under axe and again at 390px ran past 60 s on CI (about 4.5 s a page under
// axe), and the teardown aborted the goto in flight (ERR_ABORTED at /ops/platform, main CI 2026-12-03), as the member pass did
test("operator screens pass axe", async ({ browser }) => {
  // @spec §Every screen · 1, 2 (the operator's pages are screens too)
  test.setTimeout(90_000);
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await signIn(page, OPERATOR.email, OPERATOR.password);
  for (const p of OPS) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    await axe(page, p);
  }
  await ctx.close();
});

test("operator screens work at 390px", async ({ browser }) => {
  // @spec §Every screen · 1 (the operator's pages are screens too)
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await signIn(page, OPERATOR.email, OPERATOR.password);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of OPS) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} scrolls sideways at 390px`).toBeLessThanOrEqual(390);
  }
  await ctx.close();
});
