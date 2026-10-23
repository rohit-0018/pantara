// A record as one long overview under a row of tabs (the prototype's record; client call 2026-10-19, items 6–7): Work and Documents jump
// into the overview, the score's workings and the people keep tabs, and the links that name a section open the tab that holds it.
import { test, expect } from "@playwright/test";
import { setUp } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const handle = `tabs-${stamp}`;

test("a stranger lands on the overview with the wall in it; the score link opens its tab, Work jumps to the wall", async ({ page, browser }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(`g-tabs-${stamp}`);
  await page.getByLabel("Email").fill(`tabs-${stamp}@journey.test`);
  await page.getByLabel("Name").fill("Tab Owner");
  await page.getByRole("button", { name: "Allow" }).click();
  await page.getByRole("textbox", { name: "Username" }).fill(handle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);
  await setUp(page, { company: `Tabbed ${stamp}`, handle: handle });

  const s = await (await browser.newContext()).newPage();
  await s.goto(`/record/${handle}`);
  const tabs = s.getByRole("navigation", { name: "Record sections" });
  await expect(tabs.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeHidden(); // not on the first screen
  await expect(tabs.getByRole("link", { name: /People/ })).toHaveCount(0); // nothing there for a visitor: no tab
  await expect(s.getByRole("heading", { name: "The wall" })).toBeVisible(); // the wall is on the overview, empty state and all
  await expect(s.getByText("Nothing confirmed yet")).toBeVisible();

  await s.getByRole("link", { name: /How this score is made/ }).click();
  await expect(tabs.getByRole("link", { name: "Trust Score" })).toHaveAttribute("aria-current", "page");
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeVisible();

  await tabs.getByRole("link", { name: /^Work/ }).click();
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeHidden();
  await expect(tabs.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page"); // a jump link, never a panel
  await expect(s).toHaveURL(/#work$/);
  await expect(s.getByRole("heading", { name: "The wall" })).toBeInViewport();
  await tabs.getByRole("link", { name: "Overview" }).click();
  await expect(s).toHaveURL(new RegExp(`/record/${handle}$`));
  await s.context().close();
});
