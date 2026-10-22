// The handle checked as it is typed on Join (client call 2026-10-19, item 23): free, or taken with free ones to pick from.
import { test, expect } from "@playwright/test";
import { setUp } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const taken = `harbor-${stamp}`;

test("a taken handle is said at once on Join, with free ones offered; picking one is free", async ({ page, browser }) => {
  // somebody already has the handle
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-handle-${stamp}`);
  await page.getByLabel("Email").fill(`first-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("First Owner");
  await page.getByRole("button", { name: "Allow" }).click();
  await page.getByRole("textbox", { name: "Username" }).fill(taken);
  await expect(page.getByText(`@${taken} is free.`)).toBeVisible();
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);
  await setUp(page, { company: `Harbor ${stamp}`, handle: taken });

  // somebody else, signed out, tries it
  const next = await (await browser.newContext()).newPage();
  await next.goto("/join");
  const box = next.getByRole("textbox", { name: "Username" }); // "Free handles" is a label too
  await box.fill(taken);
  await expect(next.getByText("That handle is taken. Try another.")).toBeVisible();
  await expect(box).toHaveAttribute("aria-invalid", "true");
  const offered = next.getByRole("group", { name: "Free handles" }).getByRole("button");
  await expect(offered.first()).toBeVisible();
  const pick = (await offered.first().textContent())!.trim();
  await offered.first().click();
  await expect(box).toHaveValue(pick);
  await expect(next.getByText(`@${pick} is free.`)).toBeVisible();

  await box.fill("pantara-support");
  await expect(next.getByText(/reserved/)).toBeVisible();
  await next.context().close();
});
