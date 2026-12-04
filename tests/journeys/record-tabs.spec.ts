// A record in three columns under its head (the owner 2026-12-04): the overview on the left, the middle holds the posts and the wall under
// two tabs ("put a tab, one for posts and one for wall"), the score's workings open in a modal from "How this score is made".
import { test, expect } from "@playwright/test";
import { setUp } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const handle = `tabs-${stamp}`;

test("a stranger lands on the record on its posts, the wall a tab away; the score link opens its workings", async ({ page, browser }) => {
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
  await expect(tabs).toBeVisible(); // Posts and Wall over the middle column
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeHidden(); // in a closed modal until asked for
  await expect(s.getByRole("region", { name: "Posts", exact: true })).toBeVisible(); // the middle opens on their posts
  await expect(s.getByText("No posts yet")).toBeVisible();
  await expect(s.getByText("Nothing confirmed yet")).toBeHidden();
  await tabs.getByRole("link", { name: /Wall/ }).click();
  await expect(s).toHaveURL(/#wall$/);
  await expect(s.getByText("Nothing confirmed yet")).toBeVisible(); // the wall, empty state and all
  await expect(s.getByText("No posts yet")).toBeHidden();

  await s.getByRole("link", { name: /How this score is made/ }).click();
  await expect(s).toHaveURL(/#score$/);
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeVisible(); // the modal is open
  await s.getByRole("button", { name: "Close" }).click();
  await expect(s.getByRole("heading", { name: /How the score of \d+ is made/ })).toBeHidden();
  await s.context().close();
});
