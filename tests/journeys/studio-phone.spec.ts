// Every Studio surface at phone width (design/34 cycle 6): the Studio, a project's column and the Dock at 390 × 844, each with nothing
// wider than the screen, its box in reach, and a message answered.
import { test, expect, type Page } from "@playwright/test";
import { member, join } from "./helpers";

const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);
async function ask(page: Page, scope: ReturnType<Page["locator"]>, text: string) {
  const box = scope.getByRole("combobox", { name: "Message the Studio" });
  await box.scrollIntoViewIfNeeded();
  await expect(box).toBeInViewport();
  await box.fill(text);
  await box.press("Enter");
  await expect(scope.getByText(text, { exact: true })).toBeVisible();
  await expect(scope.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 30_000 });
}

test("the Studio, a project's column and the Dock fit a phone", async ({ page }, info) => {
  // @spec design/34 cycle 6
  const me = member("phone");
  await join(page, me);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/studio?new=1");
  await page.waitForLoadState("networkidle");
  await ask(page, page.locator("body"), "What does Pantara do?");
  expect(await wide(page)).toBeLessThanOrEqual(390);
  await page.waitForTimeout(1500); await page.screenshot({ path: info.outputPath("phone-studio.png") });

  // a project opened from a template: its Studio sits under the map on a phone
  await page.goto("/studio/templates");
  await page.getByRole("button", { name: /^Open a bakery\. About/ }).click();
  await page.getByRole("button", { name: /Start with this plan/ }).click();
  const panel = page.getByRole("dialog", { name: "Open a bakery" });
  for (let i = 0; i < 10; i++) {
    if (await panel.getByRole("heading", { name: "Where will it be?" }).isVisible()) break;
    await panel.getByRole("button", { name: "Next" }).click();
  }
  await panel.getByRole("textbox").fill("Bath");
  await panel.getByRole("button", { name: "Next" }).click();
  await panel.getByRole("button", { name: "I don't know yet" }).click();
  await panel.getByRole("button", { name: /Build my project/ }).click();
  await expect(page).toHaveURL(/\/projects\/P-/, { timeout: 30_000 });
  const col = page.locator(".studio-col");
  await ask(page, col, "What does this project cost?");
  expect(await wide(page)).toBeLessThanOrEqual(390);
  await page.waitForTimeout(1500); await page.screenshot({ path: info.outputPath("phone-column.png") });

  // the Dock on another page
  await page.goto("/market");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.dispatchEvent(new Event("pantara:assistant"))); // the panel as the inbox's Ask Pantara AI opens it; the bar has no pill (owner 2026-11-28)
  const dock = page.getByRole("dialog", { name: "Studio" });
  await expect(dock.getByText("The Studio", { exact: true })).toBeVisible({ timeout: 15_000 });
  await ask(page, dock, "What can I do on this page?");
  const box = await dock.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  expect(await wide(page)).toBeLessThanOrEqual(390);
  await page.waitForTimeout(800); await page.screenshot({ path: info.outputPath("phone-dock.png") });
});
