// A template used through its own questions (design/32), in a browser: the templates page, a starter's details, its researched questions
// (several answers to what the member already has), where and the budget, then Build my project, which opens the project fitted to the
// answers with the Studio saying what they changed.
import { test, expect } from "@playwright/test";
import { member, join } from "./helpers";

test("a starter template asks its own questions, then opens a project fitted to the answers, the Studio saying what changed", async ({ page }) => {
  // @spec design/32 §Using a template
  const me = member("tpl");
  await join(page, me);
  await page.goto("/studio/templates");
  await expect(page.getByRole("heading", { name: "Templates" })).toBeVisible();
  await page.getByRole("button", { name: /^Open a bakery\. About/ }).click();
  await page.getByRole("button", { name: /Start with this plan/ }).click();

  // the template's own first question: what the member has, several at once
  const panel = page.getByRole("dialog", { name: "Open a bakery" });
  await expect(panel.getByRole("heading", { name: "What do you already have?" })).toBeVisible();
  await expect(panel.getByText(/Pick all that apply/)).toBeVisible();
  const have = panel.getByRole("group").getByRole("button");
  const options = await have.allTextContents();
  expect(options[0]).toMatch(/Nothing yet, start from zero/);
  await have.nth(1).click(); await have.nth(2).click();
  await expect(have.nth(0)).toHaveAttribute("aria-pressed", "false");
  await expect(have.nth(1)).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: "Next" }).click();
  // the rest of the template's questions on their first choice (the template as written), then where and the budget
  for (let i = 0; i < 8; i++) {
    if (await panel.getByRole("heading", { name: "Where will it be?" }).isVisible()) break;
    await panel.getByRole("button", { name: "Next" }).click();
  }
  await panel.getByRole("textbox").fill("Leeds");
  await panel.getByRole("button", { name: "Next" }).click();
  await expect(panel.getByRole("heading", { name: "What is your budget for all of it?" })).toBeVisible();
  await panel.getByRole("button", { name: "Up to £50,000" }).click();
  await expect(panel.getByRole("heading", { name: "Your project" })).toBeVisible();
  await expect(panel.getByText("Leeds")).toBeVisible();
  await panel.getByRole("button", { name: /Build my project/ }).click();

  // the project, and its Studio opening on what the template made of the answers
  await expect(page).toHaveURL(/\/projects\/P-[A-Z2-9]+/, { timeout: 30_000 });
  await expect(page.getByText('Your plan from the template "Open a bakery"')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Your plan from the template "Open a bakery"\s*Based in Leeds\./)).toBeVisible(); // the brief keeps a hidden copy of the objective
  await expect(page.getByText(/^Left out: /).filter({ visible: true }).first()).toBeVisible(); // the conversation's summary
  // and kept on the project in its own fold (Checklist 32): each answer and the jobs it left out
  await page.getByText("From a template", { exact: true }).first().click();
  await expect(page.locator("#template").getByText(/^Left out: /).first()).toBeVisible();
  await expect(page.getByText(/The plan: \d+ jobs/)).toBeVisible();
});
