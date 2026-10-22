// The terms on Join (client call 2026-10-19, item 25): read in a window over the form, accepted with one press, and no account without it.
import { test, expect } from "@playwright/test";

test("the terms open in a window on Join, I accept ticks the box, and Join will not go without it", async ({ page }) => {
  await page.goto("/join");
  const box = page.getByRole("checkbox", { name: /I have read and accept/ });
  await expect(box).not.toBeChecked();
  await page.getByRole("button", { name: "terms and the data policy" }).click();
  const win = page.getByRole("dialog", { name: "Terms and data policy" });
  await expect(win).toBeVisible();
  await expect(win.getByRole("heading", { name: /^Terms · / })).toBeVisible(); // the version shown is the version recorded
  await win.getByRole("button", { name: "Not now" }).click();
  await expect(win).toBeHidden();
  await expect(box).not.toBeChecked();

  // the browser holds an unticked form back; the act refuses it as well (accounts/__tests__/terms-consent.test.ts)
  await page.getByRole("textbox", { name: /username|handle/i }).fill(`terms-${Date.now().toString(36).slice(-6)}`);
  expect(await box.evaluate((el) => (el as HTMLInputElement).validity.valueMissing)).toBe(true);

  await page.getByRole("button", { name: "terms and the data policy" }).click();
  await win.getByRole("button", { name: "I accept" }).click();
  await expect(win).toBeHidden();
  await expect(box).toBeChecked();
});
