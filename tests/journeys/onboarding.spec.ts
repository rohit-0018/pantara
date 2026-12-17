// The onboarding wizard (Kirill 2026-10-21, stages 2 to 5; Rohit 2026-10-24): you or a company first, then what brings you, sectors, what is worth it, then the count of
// what fits; "Take me to them" opens the Market on exactly the jobs counted, and Home stops asking.
import { test, expect } from "@playwright/test";

const stamp = Date.now().toString(36).slice(-6);

test("a new member goes who → me → intent → fields of work → prefs → links → done, and lands on the Market showing the count", async ({ page }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-onb-${stamp}`);
  await page.getByLabel("Email").fill(`onb-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("Olu Onboard");
  await page.getByRole("button", { name: "Allow" }).click();
  await page.getByRole("textbox", { name: "Username" }).fill(`onb-${stamp}`);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).toHaveURL(/\/start$/); // the provider confirmed the email, so the wizard comes straight after Join

  // the required question comes first, as a modal with no Skip and no close (Rohit 2026-10-24)
  const wizard = page.getByRole("dialog", { name: "You or a company" });
  await expect(wizard).toBeVisible();
  await expect(page.getByText("Skip this question")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Skip the rest|Close/ })).toHaveCount(0);
  await page.goto("/work"); // every member page opens the wizard until it is answered
  await expect(page).toHaveURL(/\/start$/);
  await page.goto("/start?step=sectors"); // nothing past it opens either
  await expect(page).toHaveURL(/step=who/);
  await page.getByText("Just me", { exact: false }).first().click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/step=me/);
  await page.getByRole("link", { name: "Skip this question" }).click();

  await expect(page.getByRole("heading", { name: "What brings you" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Close and skip the rest" })).toBeVisible(); // optional now: Skip and close are offered
  await page.getByLabel("Say it in a sentence if you like").fill("I build front ends for DeFi teams");
  await page.getByRole("checkbox", { name: /I do work for others/ }).check();
  await page.reload(); // a refresh keeps what was typed on the step, and the wizard stays where it was
  await expect(page.getByRole("heading", { name: "What brings you" })).toBeVisible();
  await expect(page.getByLabel("Say it in a sentence if you like")).toHaveValue("I build front ends for DeFi teams");
  await expect(page.getByRole("checkbox", { name: /I do work for others/ })).toBeChecked();
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "Your industry or your fields of work", exact: true })).toBeVisible();
  await expect(page.getByText("What work do you do?")).toBeVisible(); // a worker picks fields of work, up to five, by bracket (client checklist, item 80.3)
  await page.locator("label", { hasText: "Smart contracts and protocols" }).first().click();
  await page.locator("label", { hasText: /^Websites/ }).first().click();
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "What is worth it" })).toBeVisible();
  await page.locator("label", { hasText: /^Any$/ }).click();
  await page.locator("label", { hasText: "Equity" }).click();
  await page.getByRole("button", { name: "Next" }).click();

  // links: website, X, GitHub, Instagram; Pantara AI drafts the work card from them (client checklist, item 80.5). Nothing typed, so on.
  await expect(page.getByRole("heading", { name: "Your links" })).toBeVisible();
  await expect(page.getByLabel("Website", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "What we have for you" })).toBeVisible();
  const said = await page.getByText(/We have \d+ jobs? in 2 fields of work that can be taken now/).textContent();
  const n = Number(/We have (\d+)/.exec(said ?? "")?.[1]);
  if (n > 0) {
    await page.getByRole("link", { name: "Take me to them" }).click();
    await expect(page).toHaveURL(/\/market\?field=(PR%2CFE|FE%2CPR)/);
    // the Market's total is the count we said: its "N jobs" line, not the first bare number (the right column's field counts come first in the
    // page and are hidden below xl, so a bare number matched a hidden one)
    await expect(page.getByText(new RegExp(`^${n} jobs?$`)).first()).toBeVisible();
    await page.goBack();
  }
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Start", exact: true })).toHaveCount(0); // Home stops asking

  await page.goto("/settings#preferences");
  await expect(page.locator("#preferences").getByText("I do work for others")).toBeAttached();
});
