// The project's Studio column is the Studio itself (design/34 cycle 2): a project opened from a template, then in its column the same
// conversation as /studio: the summary it opened on, the "/" menu, a message answered, Retry under the answer and Edit on the message.
import { test, expect } from "@playwright/test";
import { member, join } from "./helpers";

test("the project's column has the Studio's own powers", async ({ page }, info) => {
  // @spec design/34 cycle 2
  const me = member("col");
  await join(page, me);
  await page.goto("/studio/templates");
  await page.getByRole("button", { name: /^Open a bakery\. About/ }).click();
  await page.getByRole("button", { name: /Start with this plan/ }).click();
  const panel = page.getByRole("dialog", { name: "Open a bakery" });
  for (let i = 0; i < 10; i++) {
    if (await panel.getByRole("heading", { name: "Where will it be?" }).isVisible()) break;
    await panel.getByRole("button", { name: "Next" }).click();
  }
  await panel.getByRole("textbox").fill("York");
  await panel.getByRole("button", { name: "Next" }).click();
  await panel.getByRole("button", { name: "I don't know yet" }).click();
  await panel.getByRole("button", { name: /Build my project/ }).click();
  await expect(page).toHaveURL(/\/projects\/P-[A-Z2-9]+/, { timeout: 30_000 });

  // the Summary counts the plan's work, not posted jobs alone (project cycle 1)
  const summary = page.locator("section[aria-labelledby=ps-h]");
  await expect(summary).toContainText(/Not posted yet: \d+ jobs/);
  await expect(summary).toContainText(/Pantara AI made 0 of \d+/);
  await expect(summary).toContainText("Total"); // the one total the plan page shows, Pantara's fee in it (Checklist 28)
  await expect(summary).not.toContainText("0 of 0");
  const col = page.locator(".studio-col");
  await expect(col.getByText('Your plan from the template "Open a bakery"')).toBeVisible({ timeout: 15_000 });
  const box = col.getByRole("combobox", { name: "Message the Studio" });
  await box.fill("/");
  await expect(col.getByText("What the Studio can do")).toBeVisible();
  await box.fill("What does this project cost in total?");
  await box.press("Enter");
  await expect(col.getByText("What does this project cost in total?", { exact: true })).toBeVisible();
  await expect(col.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 30_000 });
  await expect(col.getByRole("button", { name: /Retry/ })).toBeVisible();
  await expect(col.getByText(/^Nothing is posted yet\. The plan has \d+ jobs/)).toBeVisible(); // said from its plan, not "no jobs yet"
  await page.reload();
  await expect(col.getByRole("button", { name: /Edit/ }).first()).toBeVisible({ timeout: 15_000 });
  // the Projects list tells the same story: planned work, not "No jobs in it yet" (design/35 cycle 2)
  const at = page.url();
  await page.goto("/projects");
  const card = page.getByRole("link", { name: /Open a bakery/ }).first();
  await expect(card).toContainText(/\d+ planned/);
  await expect(card).toContainText("Nothing posted yet"); // a chip in words since the list's restyle (2026-12-08)
  await expect(card).not.toContainText("No jobs in it yet");
  await page.goto(at);
  await page.waitForTimeout(1500); // the page's opening reveal
  await page.screenshot({ path: info.outputPath("column.png") });
});
