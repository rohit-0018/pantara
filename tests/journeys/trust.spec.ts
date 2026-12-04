// The Trust Score in Settings (client call 2026-10-19, items 9–10): yours in full, and "the score only" for everybody else when you say so.
import { test, expect } from "@playwright/test";
import { setUp } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const ana = { sub: `g-trust-${stamp}`, email: `ana-${stamp}@journey.test`, name: "Ana Lima", handle: `ana-${stamp}` };

test("see your own Trust Score in Settings, then show others the figure only", async ({ page, browser }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(ana.sub);
  await page.getByLabel("Email").fill(ana.email);
  await page.getByLabel("Name").fill(ana.name);
  await page.getByRole("button", { name: "Allow" }).click();
  await page.getByLabel("Username").fill(ana.handle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);
  await setUp(page, { company: `Lima Labs ${stamp}`, handle: ana.handle });

  await page.goto("/settings#trust");
  const room = page.locator("#trust");
  await expect(room.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeVisible();
  await expect(room.getByRole("heading", { name: "Raise your score" })).toBeVisible();

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/record/${ana.handle}#score`); // the address opens the score's modal
  await expect(stranger.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeVisible();

  await room.getByLabel("What they see").selectOption("score"); // saved the moment it changes, no Save button
  await expect(room.getByLabel("What they see").locator("xpath=ancestor::form").locator("[aria-live]")).toContainText("Others who see your score see the figure only. You still see all of it.");
  await expect(room.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeVisible(); // still all of it for you

  await stranger.reload();
  await expect(stranger.getByText(/shows its Trust Score, \d+ out of 100, but not how it is made/)).toBeVisible();
  await expect(stranger.getByRole("heading", { name: /How the score of \d+ is made/ })).toHaveCount(0);
  await stranger.context().close();
});
