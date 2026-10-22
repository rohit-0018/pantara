// The work card and the social card, end to end (client call 2026-10-19, items 12–17): written in Settings, private until posted,
// then flipped on the record by a stranger, who reads only the items marked Anyone.
import { test, expect } from "@playwright/test";

const stamp = Date.now().toString(36).slice(-6);
const kim = { sub: `g-card-${stamp}`, email: `kim-${stamp}@journey.test`, name: "Kim Osei", handle: `kim-${stamp}` };

test("write a social card, post it, and a stranger flips to it and reads only what is for anyone", async ({ page, browser }) => {
  // join through the stand-in provider: the address is confirmed at once, so the card can be saved straight away
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await page.getByLabel("Subject").fill(kim.sub);
  await page.getByLabel("Email").fill(kim.email);
  await page.getByLabel("Name").fill(kim.name);
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/join\?via=1/);
  const personHandle = `u-${kim.handle}`.slice(0, 30);
  await page.getByLabel(/username|handle/i).fill(personHandle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);

  await page.goto("/start?step=who");
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(`Osei Studio ${stamp}`);
  await page.getByLabel("Company handle").fill(kim.handle);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);

  await page.goto("/settings#cards");
  const room = page.locator("#cards");
  await expect(room.getByText("Starts switched off. Add something first.")).toBeVisible();
  await room.getByLabel("In a line", { exact: true }).fill("Weekend sailor");
  await room.getByLabel("Outside work", { exact: true }).fill("Sailing\nChess");
  await room.getByLabel("Charities I support", { exact: true }).fill("Ocean Trust");
  await room.getByLabel("Who sees In a line").selectOption("anyone");
  await room.getByLabel("Who sees Charities I support").selectOption("me");
  await room.getByRole("button", { name: "Save the social card" }).click();
  await expect(room.getByText("Saved. Only you see it until you post it.")).toBeVisible();

  // not posted: a stranger sees the person but no social side
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/record/${kim.handle}#people`); // the people are a tab on the record
  await expect(stranger.getByRole("button", { name: /Flip to their social side/ })).toHaveCount(0);

  await room.getByRole("button", { name: "Post my social card" }).click();
  await expect(room.getByText(/Posted\. People can flip your card/)).toBeVisible();

  await stranger.reload();
  await stranger.getByRole("button", { name: /Flip to their social side/ }).click();
  await expect(stranger.getByText("Weekend sailor")).toBeVisible();
  await expect(stranger.getByText("Sailing")).toHaveCount(0); // Pantara members only
  await expect(stranger.getByText("Ocean Trust")).toHaveCount(0); // only me: never sent
  await stranger.getByRole("button", { name: /Back to work/ }).click();

  await room.getByRole("button", { name: "Take it down" }).click();
  await expect(room.getByText("Taken down. Only you see your social card now.")).toBeVisible();
  await stranger.reload();
  await expect(stranger.getByRole("button", { name: /Flip to their social side/ })).toHaveCount(0);
  await stranger.context().close();
});
