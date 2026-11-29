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
  await expect(page.getByRole("link", { name: "Ask about this page" })).toHaveCount(0); // no pill in the bar (owner 2026-11-28)
  await expect(page.getByRole("button", { name: /notes on this screen/ })).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("pantara:assistant"))); // the panel as the inbox's Ask Pantara AI opens it; the bar has no pill (owner 2026-11-28)
  // one who may act for a company asks the Studio itself here (design/34 cycle 3): its intro, its questions, its answer
  const dock = page.getByRole("dialog", { name: "Studio" });
  await expect(dock.locator("header").getByText(/^About /)).toBeVisible();
  await expect(dock.getByText("The Studio", { exact: true })).toBeVisible({ timeout: 15_000 });
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} — ${v.help}`)).toEqual([]);
  await dock.getByRole("button", { name: "What can I do on this page?" }).click();
  await expect(dock.locator("ol[aria-live=polite] > li").nth(1)).toContainText(/Market/, { timeout: 30_000 }); // the page's own guide answers
  await expect(dock.getByRole("combobox", { name: "Message the Studio" })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("dock.png") });
  // it stays open across a page change; Escape closes it and the bar's help opens it again without leaving the page (one top control, 2026-11-10)
  await page.getByRole("link", { name: "My Work" }).first().click();
  await expect(page).toHaveURL(/\/work/);
  await expect(dock).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dock).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("pantara:assistant"))); // the panel as the inbox's Ask Pantara AI opens it; the bar has no pill (owner 2026-11-28)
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
  await expect(page.getByRole("dialog", { name: /Assistant|Studio/ })).toHaveCount(0);
});

test("on a wide screen the Studio docks on the right the full height, the page makes room for it, and its edge drags (user 2026-11-29)", async ({ browser }) => {
  // @spec design/34 · one side panel 2026-11-29
  const m = member("dockwide");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await join(page, m);
  await page.goto("/money");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.dispatchEvent(new Event("pantara:assistant")));
  const dock = page.getByRole("dialog", { name: "Studio" });
  await expect(dock).toBeVisible();
  const box = (await dock.boundingBox())!;
  expect(Math.round(box.x + box.width)).toBe(1440); expect(Math.round(box.y)).toBe(0); expect(Math.round(box.height)).toBe(900);
  await expect.poll(async () => (await page.locator("#main").boundingBox())!.x + (await page.locator("#main").boundingBox())!.width).toBeLessThanOrEqual(box.x + 1); // nothing under it
  const grip = dock.getByRole("separator", { name: "Drag to widen the Studio" });
  await grip.focus(); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
  await expect.poll(async () => (await dock.boundingBox())!.width).toBeGreaterThan(box.width);
  await ctx.close();
});
