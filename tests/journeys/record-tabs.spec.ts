// A record as a short first screen with tabs (client call 2026-10-19, items 6–7): the overview first, the rest one press away, and the
// links that name a section open its tab.
import { test, expect } from "@playwright/test";

const stamp = Date.now().toString(36).slice(-6);
const handle = `tabs-${stamp}`;

test("a stranger lands on a short overview; the score link and the tabs open the rest", async ({ page, browser }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-tabs-${stamp}`);
  await page.getByLabel("Email").fill(`tabs-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("Tab Owner");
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
  await page.getByLabel("Company name").fill(`Tabbed ${stamp}`);
  await page.getByLabel("Company handle").fill(handle);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);

  const s = await (await browser.newContext()).newPage();
  await s.goto(`/record/${handle}`);
  const tabs = s.getByRole("navigation", { name: "Record sections" });
  await expect(tabs.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeHidden(); // not on the first screen
  await expect(tabs.getByRole("link", { name: /People/ })).toHaveCount(0); // nothing there for a visitor: no tab

  await s.getByRole("link", { name: /How this score is made/ }).click();
  await expect(tabs.getByRole("link", { name: "Trust Score" })).toHaveAttribute("aria-current", "page");
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeVisible();

  await tabs.getByRole("link", { name: /^Work/ }).click();
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeHidden();
  await tabs.getByRole("link", { name: "Overview" }).click();
  await expect(s).toHaveURL(new RegExp(`/record/${handle}$`));
  await s.context().close();
});
