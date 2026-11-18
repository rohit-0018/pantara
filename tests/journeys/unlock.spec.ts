// Places that open one after another (client 2026-11-18: new members found Pantara overwhelming; modules/search/unlock).
import { test, expect } from "@playwright/test";
import { member, join, context } from "./helpers";

test("a new member starts with Home and the Market; the rest say how they open, and Show everything opens them on this device", async ({ browser }) => {
  // @spec Navigation · places open one after another
  const m = member("unlock");
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await join(page, m);
  await page.goto("/");
  const rail = page.getByRole("complementary", { name: "Places and account" }).getByRole("navigation", { name: "Places" });
  await expect(rail.getByRole("link", { name: /Home/ })).toBeVisible();
  await expect(rail.getByRole("link", { name: /Market/ })).toBeVisible();
  // My Work is not a door yet: a button that says how it opens, and the note it opens points at the first steps
  await expect(rail.getByRole("link", { name: /My Work/ })).toHaveCount(0);
  const locked = rail.getByRole("button", { name: /My Work, not open yet\. Opens with your first job/ });
  await locked.click();
  const note = page.getByRole("dialog", { name: "My Work is not open yet" });
  await expect(note).toBeVisible();
  await expect(note.getByRole("link", { name: "Your first steps" })).toHaveAttribute("href", "/#getting-around");
  await page.keyboard.press("Escape");
  await expect(note).toHaveCount(0);
  // Home walks the three steps, the first to do now
  const card = page.locator("#getting-around");
  await expect(card.getByText("Getting around · 0 of 3 done")).toBeVisible();
  await expect(card.getByRole("link", { name: "Post a job" })).toBeVisible();
  // the page itself still opens by its address: only the way round changes
  await page.goto("/work");
  await expect(page).toHaveURL(/\/work/);
  // Show everything: every place on this device; and back
  await page.goto("/");
  await card.getByRole("button", { name: "Show everything now" }).click();
  await expect(rail.getByRole("link", { name: /My Work/ })).toBeVisible();
  await card.getByRole("button", { name: "Open them as I go" }).click();
  await expect(rail.getByRole("button", { name: /My Work, not open yet/ })).toBeVisible();
});
