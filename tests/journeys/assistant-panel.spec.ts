// The assistant on every page (design/09 §The panel on every page).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { member, join, context } from "./helpers";

test("the assistant opens on any page, answers a question about it for free, and keeps going across pages", async ({ browser }) => {
  const m = member("dock");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await join(page, m);
  // a new member's My Work opens with their first job (search/unlock); "Show everything" opens it now, as a member may choose. Set
  // before the first page, not after the panel is open: a reload closes the panel, which is kept for the visit, not the device
  await page.evaluate(() => { document.cookie = "pantara-nav=all; path=/; samesite=lax"; });
  await page.goto("/market");
  await page.locator('a[aria-label="Ask about this page"]').click(); // the bar's pill: the floating button went (2026-11-23)
  const dock = page.getByRole("dialog", { name: "Assistant" });
  await expect(dock.locator("header").getByText(/^About /)).toBeVisible();
  await expect(dock.getByText(/Questions about this page are free/)).toBeVisible();
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} — ${v.help}`)).toEqual([]);
  await dock.getByRole("button", { name: "What can I do on this page?" }).click();
  await expect(dock.locator('[data-turn="answer"]').first()).toBeVisible({ timeout: 30_000 });
  // it stays open across a page change; Escape closes it and the bar's help opens it again without leaving the page (one top control, 2026-11-10)
  await page.getByRole("link", { name: "My Work" }).first().click();
  await expect(page).toHaveURL(/\/work/);
  await expect(dock).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dock).toHaveCount(0);
  await page.getByRole("button", { name: "Open the notes on this screen" }).click();
  await page.locator('a[aria-label="Ask about this page"]').click();
  await expect(dock).toBeVisible();
  await expect(page).toHaveURL(/\/work/);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await ctx.close();
});

test("signed out, there is no assistant panel", async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/market");
  await expect(page.getByRole("link", { name: "Ask about this page" })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Assistant" })).toHaveCount(0);
});
