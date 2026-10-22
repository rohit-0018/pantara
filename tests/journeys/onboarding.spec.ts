// The questions after joining (client call 2026-10-19, items 16 and 24): offered first on Home, answered one at a time, and each answer
// lands where it lives — the company's fields and place on the record, the hobbies on a social card that stays private.
import { test, expect } from "@playwright/test";

const stamp = Date.now().toString(36).slice(-6);
const handle = `start-${stamp}`;

test("a new member answers three questions; the record and the social card are filled, and Home stops asking", async ({ page }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-start-${stamp}`);
  await page.getByLabel("Email").fill(`start-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("Sam Starter");
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/join\?via=1/);
  const personHandle = `u-${handle}`.slice(0, 30);
  await page.getByLabel(/username|handle/i).fill(personHandle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);

  await page.goto("/start?step=who");
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(`Starter ${stamp}`);
  await page.getByLabel("Company handle").fill(handle);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);

  await page.goto("/");
  await page.getByRole("link", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/start/);
  await expect(page.getByRole("heading", { name: "What you do" })).toBeVisible();
  await page.locator("label", { hasText: "Protocol Engineering" }).click();
  await page.getByLabel("What you do, in a few words").fill("Audits for DeFi teams");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "Away from work" })).toBeVisible();
  await page.getByLabel("Hobbies and what you enjoy").fill("Sailing\nChess");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "Where you are" })).toBeVisible();
  await page.getByLabel("Where the company is").fill("Lisbon");
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Start", exact: true })).toHaveCount(0); // Home stops asking

  await page.goto(`/record/${handle}`);
  await expect(page.getByText("Lisbon").first()).toBeVisible();
  await expect(page.getByText("Audits for DeFi teams").first()).toBeVisible();
  await page.goto("/settings#cards");
  await expect(page.locator("#cards").getByText("Social · only you")).toBeVisible(); // started, and private until posted
  await expect(page.locator("#cards").getByText("Sailing").first()).toBeVisible();
});
