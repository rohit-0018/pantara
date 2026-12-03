// A person's cards, end to end (client call 2026-10-19, items 12 to 17; Kirill 2026-12-03: "social card is Pantara Life, put it as coming
// soon"): Settings shows the work card as people meet it and Pantara Life as coming soon, with nothing to write; on the record a stranger
// meets the person's card, turns it to Pantara Life's coming soon, and opens the person's own profile.
import { test, expect } from "@playwright/test";
import { setUp } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const kim = { sub: `g-card-${stamp}`, email: `kim-${stamp}@journey.test`, name: "Kim Osei", handle: `kim-${stamp}` };

test("Pantara Life is coming soon in Settings and on the card; the card opens the person's profile", async ({ page, browser }) => {
  // join through the stand-in provider: the address is confirmed at once
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(kim.sub);
  await page.getByLabel("Email").fill(kim.email);
  await page.getByLabel("Name").fill(kim.name);
  await page.getByRole("button", { name: "Allow" }).click();
  await page.getByLabel("Username").fill(kim.handle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);
  await setUp(page, { company: `Osei Studio ${stamp}`, handle: kim.handle });

  await page.goto("/settings#cards");
  const room = page.locator("#cards");
  const life = room.getByRole("article", { name: "Pantara Life" });
  await expect(life.getByText("Coming soon", { exact: true })).toBeVisible();
  await expect(room.getByRole("button", { name: "Save the social card" })).toHaveCount(0);

  // a headline puts the person on the record's People tab
  await page.goto("/settings#account");
  const acc = page.locator("#account");
  await acc.getByLabel("Headline").fill("Head of audits");
  await acc.getByRole("button", { name: "Save profile" }).click();
  await expect(acc.getByLabel("Headline")).toHaveValue("Head of audits");

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/record/${kim.handle}#people`);
  await stranger.getByRole("button", { name: "Pantara Life" }).first().click();
  await expect(stranger.getByText("Coming soon", { exact: true }).first()).toBeVisible();
  await stranger.getByRole("button", { name: "Back to work" }).first().click();
  await stranger.getByRole("link", { name: "View profile" }).first().click();
  await expect(stranger).toHaveURL(new RegExp(`/record/${kim.handle}/people/`));
  await expect(stranger.getByRole("heading", { level: 1, name: kim.name })).toBeVisible();
  await expect(stranger.getByRole("heading", { name: "Track record" })).toBeVisible();
  await stranger.context().close();
});
