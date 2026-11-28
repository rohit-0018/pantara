// The Studio's typeahead in the browser (design/29 §Typeahead, reworked 2026-11-28): "/" is the command menu, a sentence under way is only
// completed, and "create a plan for this" under an answer is offered the answer as jobs, never "Draft a job" in place of the sentence.
import { test, expect } from "@playwright/test";
import { member, join } from "./helpers";

test("/ lists what the Studio can do; a sentence under an answer is completed, never replaced by a generic action", async ({ page }, info) => {
  // @spec design/29 §Typeahead
  const me = member("sug");
  await join(page, me);
  await page.goto("/studio?new=1");
  await page.waitForLoadState("networkidle");
  const box = page.getByRole("combobox", { name: "Message the Studio" });
  const list = page.getByRole("listbox", { name: "Suggestions" });

  await box.fill("/");
  await expect(page.getByText("What the Studio can do")).toBeVisible();
  expect(await list.getByRole("option").count()).toBeGreaterThanOrEqual(8);
  await page.waitForTimeout(1500); // the page's opening reveal
  await page.screenshot({ path: info.outputPath("slash.png") });
  await box.fill("/owed");
  await expect(list.getByRole("option")).toHaveCount(1);
  await box.press("ArrowDown"); await box.press("Tab");
  await expect(box).toHaveValue("What am I owed?");
  await box.fill("");

  // an answer above, then words that point back at it
  await box.fill("What does Pantara do?");
  await box.press("Enter");
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 30_000 });
  await page.waitForURL(/\/studio\?c=/); await page.waitForLoadState("networkidle");
  await box.fill("create a plan for this");
  await expect(list.getByRole("option").first()).toContainText("Turn the answer above into a plan of priced jobs");
  await expect(list).not.toContainText("Draft a job");
  await expect(list).not.toContainText("Post a job");
  await page.screenshot({ path: info.outputPath("plan-this.png") });
  // a sentence with no such ask is left alone
  await box.fill("I think my landing page needs a better headline for the summer");
  await page.waitForTimeout(400);
  await expect(list).toHaveCount(0);
});
