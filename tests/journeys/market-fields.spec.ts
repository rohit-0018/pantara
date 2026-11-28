// Walkthrough 2026-10-24 M7: two fields picked on the Market, saved as one search that names both.
import { test, expect } from "@playwright/test";
import { member, join, context } from "./helpers";

test("pick two fields on the Market, save the search, and Saved names both", async ({ browser }) => {
  const m = member("fields");
  const page = await (await context(browser)).newPage();
  await join(page, m);
  // a job in each of two fields, so both are offered in the Field menu
  const names: string[] = [];
  for (const f of ["PR", "SC"]) {
    await page.goto("/jobs/new");
    await page.locator('input[name="title"]').fill(`Two-field probe ${f} ${m.handle}`);
    await page.locator('textarea[name="description"]').fill("A job so the Market has this field.");
    await page.locator('select[name="fieldId"]').selectOption(f);
    names.push((await page.locator(`select[name="fieldId"] option[value="${f}"]`).innerText()).trim());
    await page.locator('input[name="price"]').fill("900");
    await page.getByPlaceholder("Criterion 1").fill("Done as described");
    await page.getByRole("button", { name: "Post it" }).click();
    await expect(page).toHaveURL(new RegExp(`/jobs/J-${f}`));
  }
  const [first, second] = names as [string, string];
  await page.goto("/market");
  const menu = page.locator("details[data-menu]", { has: page.locator("summary", { hasText: /^Field/ }) });
  await menu.locator("summary").click();
  await menu.locator("a").filter({ hasText: first }).click();
  await expect(page).toHaveURL(/field=PR$/);
  await menu.locator("summary").click(); // the menu stays: a second field adds to the first
  await menu.locator("a").filter({ hasText: second }).click();
  await expect(page).toHaveURL(/field=PR%2CSC/);
  await expect(menu.locator("summary")).toContainText("Fields · 2");
  const filters = page.getByRole("region", { name: "Filters" });
  await expect(filters.getByRole("link", { name: new RegExp(`^${first}`) })).toBeVisible();
  await expect(filters.getByRole("link", { name: new RegExp(`^${second}`) })).toBeVisible();
  await expect(page.getByText(`Two-field probe PR ${m.handle}`)).toBeVisible();
  await expect(page.getByText(`Two-field probe SC ${m.handle}`)).toBeVisible();

  await page.locator("summary", { hasText: "Save this search" }).click();
  await page.getByLabel("Name this search").fill("Two fields");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText('Saved as "Two fields"')).toBeVisible();
  await page.goto("/market/saved");
  await page.locator("summary", { hasText: "Saved searches" }).click(); // kept in their own pill at the row's end (PR #42)
  await expect(page.getByText(`${first} or ${second}`)).toBeVisible();
  await expect(page.locator("summary", { hasText: "Saved searches" })).toContainText("1 of 3"); // Free keeps 3 (Pantara-Plans.pdf p2), said on the pill (PR #42)
});

// Walkthrough 2026-10-24 P9, P11: the card says what Post would refuse, and the refusal marks and focuses its own field.
test("an offer to your own company, and USDC-only on a held pound price, are said on the card and on the field", async ({ browser }) => {
  const m = member("refuse");
  const page = await (await context(browser)).newPage();
  await join(page, m);
  const fill = async () => {
    await page.goto("/jobs/new");
    await page.locator('input[name="title"]').fill(`Refusal probe ${m.handle}`);
    await page.locator('select[name="fieldId"]').selectOption("PR");
    await page.locator('input[name="price"]').fill("900");
    await page.getByPlaceholder("Criterion 1").fill("Done as described");
  };
  await fill();
  const handle = page.locator('input[name="inviteCompany"]');
  await handle.fill(`@${m.handle}`);
  await expect(page.getByText("It is offered to your own company").filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText("Ready to post.").filter({ visible: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(page.getByText(/^That is your own company\./).first()).toBeVisible();
  await expect(handle).toHaveAttribute("aria-invalid", "true");
  await expect(handle).toBeFocused();

  await fill();
  await page.locator('input[name="kinds"][value="fiat"]').uncheck();
  await page.locator('input[name="kinds"][value="other"]').check();
  await expect(page.getByText(/A GBP price is held and paid by bank or card/).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(page.locator('input[name="kinds"]').first()).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/jobs\/new/);
});
