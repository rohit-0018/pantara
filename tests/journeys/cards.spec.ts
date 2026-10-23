// The work card and the social card, end to end (client call 2026-10-19, items 12–17): written in Settings, private until posted,
// then flipped on the record by a stranger, who reads only the items marked Anyone.
import { test, expect } from "@playwright/test";
import { setUp } from "./helpers";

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
  await page.getByLabel("Username").fill(kim.handle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);
  await setUp(page, { company: `Osei Studio ${stamp}`, handle: kim.handle });

  await page.goto("/settings#cards");
  const room = page.locator("#cards");
  await expect(room.getByText("Starts switched off. Add something first.")).toBeVisible();
  await room.getByLabel("In a line", { exact: true }).fill("Weekend sailor");
  // a list is tags: Enter adds one, a comma too, and a tag still being typed is kept when the card is saved
  const hobbies = room.getByLabel("Outside work", { exact: true });
  await hobbies.fill("Sailing"); await hobbies.press("Enter");
  await hobbies.fill("Chess,");
  await expect(room.getByRole("button", { name: "Remove Chess" })).toBeVisible();
  await room.getByLabel("Charities I support", { exact: true }).fill("Ocean Trust");
  await room.getByRole("group", { name: "Who sees In a line" }).getByLabel("Anyone").check();
  await room.getByRole("group", { name: "Who sees Charities I support" }).getByLabel("Only me").check();
  // the preview is the card people meet: a member is not shown what only you see
  const preview = room.getByRole("complementary", { name: "How people see your card" });
  await expect(preview.getByText(/A member does not see you on the record at all: your social card is not posted/)).toBeVisible();
  await preview.getByLabel("You").check();
  await expect(preview.getByText("Ocean Trust")).toBeVisible();
  await room.getByRole("button", { name: "Save the social card" }).click();
  await expect(room.getByText("Saved. Only you see it until you post it.")).toBeVisible();

  // not posted: a stranger sees the person but no social side
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/record/${kim.handle}#people`); // the people are a tab on the record
  await expect(stranger.getByRole("button", { name: /Flip to their social side/ })).toHaveCount(0);

  await room.getByRole("button", { name: "Post my social card" }).click();
  await expect(room.getByText(/Posted\. People can flip your card/)).toBeVisible();
  await preview.getByLabel("Signed out").check();
  await expect(preview.getByText("Hidden from them: Outside work, Charities I support.")).toBeVisible();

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
