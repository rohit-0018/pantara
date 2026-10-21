// Every setting, changed in a browser, and seen to take effect somewhere else: the preferences (zone, date format, currency), the profile,
// the company and its fields, the handle, privacy and measurement, the password and the email, an invitation, and closing the account.
import { test, expect, type Page } from "@playwright/test";
import { context, join, member } from "./helpers";
import { lastCode } from "./db";

const saved = (p: Page, text: string | RegExp) => expect(p.getByText(text).first()).toBeVisible();

test("every setting saves and shows where it is used", async ({ browser }) => {
  test.setTimeout(180_000);
  const m = member("set");
  const page = await (await context(browser)).newPage();
  await join(page, m);

  // preferences: the zone, the date format and the currency, read back in the list and used on other screens
  await page.goto("/settings#account");
  const acc = page.locator("section#account");
  await acc.getByLabel("Timezone").selectOption("America/New_York");
  await acc.getByLabel("Currency").selectOption("USD");
  await acc.getByLabel("Date format").selectOption("yyyy-MM-dd");
  await acc.getByRole("button", { name: "Save preferences" }).click();
  await saved(page, "Saved. Every screen uses it from now.");
  await page.goto("/settings#preferences");
  const prefs = page.locator("section#preferences");
  for (const v of ["America/New_York", "USD", "yyyy-MM-dd"]) await expect(prefs.getByText(v, { exact: true })).toBeVisible();
  await page.goto("/jobs/new");
  await expect(page.locator('select[name="currency"]')).toHaveValue("USD"); // a new job is in the member's currency
  await page.goto("/settings#security");
  await expect(page.locator("section#sessions").getByText(/\d{4}-\d{2}-\d{2}/).first()).toBeVisible(); // dates in the chosen format

  // the profile
  await page.goto("/settings#account");
  await acc.getByLabel("Headline").fill("Rollups, shipped on a date");
  await acc.getByRole("button", { name: "Save profile" }).click();
  await saved(page, "Your profile is updated.");
  await page.goto("/settings#account");
  await expect(acc.getByLabel("Headline")).toHaveValue("Rollups, shipped on a date");

  // the company: its trade is on the record, and off the directory it is not found
  await page.goto("/settings#company");
  const co = page.locator("section#company");
  await co.getByLabel("Trade").fill("Rollup engineering");
  await co.getByLabel("Location").fill("Lisbon");
  await co.getByRole("button", { name: "Save company" }).click();
  await saved(page, /^Saved\.$/);
  await page.goto(`/record/${m.handle}`);
  await expect(page.getByText("Rollup engineering").first()).toBeVisible();
  await page.goto("/settings#company");
  await co.getByRole("checkbox", { name: /Appear in the public directory/ }).uncheck();
  await co.getByRole("button", { name: "Save company" }).click();
  await saved(page, /^Saved\.$/);
  await page.goto("/settings#preferences");
  await expect(prefs.getByText("Listed in the company directory").locator("xpath=..").getByText("No", { exact: true })).toBeVisible();

  // fields, kept on reload
  await page.goto("/settings#company");
  await co.locator('input[name="worked"]').first().check();
  await co.getByRole("button", { name: "Save fields" }).click();
  await page.goto("/settings#company");
  await expect(co.locator('input[name="worked"]').first()).toBeChecked();

  // the handle: the new address opens the record, and the old one sends there
  const next = `${m.handle}-x`.slice(0, 30);
  await page.goto("/settings#company");
  await co.getByLabel(/^Handle/).fill(next);
  await co.getByRole("button", { name: "Change address" }).click();
  await expect(page.getByText(new RegExp(next)).first()).toBeVisible();
  await page.goto(`/record/${m.handle}`);
  await expect(page).toHaveURL(new RegExp(`/record/${next}`));

  // privacy and measurement, read back in the list
  await page.goto("/settings#privacy");
  const priv = page.locator("section#privacy");
  await priv.getByLabel("Who may write to you").selectOption("worked_with");
  await priv.getByRole("button", { name: "Save" }).first().click();
  await saved(page, "Saved. Every screen uses it from now.");
  await page.goto("/settings#privacy");
  await priv.getByRole("checkbox", { name: /analytics/ }).check();
  await priv.getByRole("checkbox", { name: /analytics/ }).locator("xpath=ancestor::form[1]").getByRole("button", { name: "Save" }).click();
  await saved(page, "Allowed.");
  await page.goto("/settings#privacy");
  await priv.getByRole("checkbox", { name: /product news/ }).check();
  await priv.getByRole("checkbox", { name: /product news/ }).locator("xpath=ancestor::form[1]").getByRole("button", { name: "Save" }).click();
  await saved(page, "Allowed.");
  await page.goto("/settings#preferences");
  const row = (what: string) => prefs.getByText(what, { exact: true }).locator("xpath=..");
  await expect(row("Who may write to you").getByText("Only companies you have worked with")).toBeVisible();
  await expect(row("Non-essential analytics").getByText("On", { exact: true })).toBeVisible();
  await expect(row("Product news by email").getByText("On", { exact: true })).toBeVisible();

  // an invitation, then withdrawn
  await page.goto("/settings#company");
  const invitee = `inv-${m.handle}@journey.test`;
  await page.getByLabel("Colleague's email").fill(invitee);
  await page.getByRole("button", { name: "Invite" }).click();
  await saved(page, `Invitation sent to ${invitee} as manager. It works for 7 days.`);
  await page.goto("/settings#company");
  const inv = page.getByText(invitee).locator("xpath=ancestor::div[1]");
  await inv.getByRole("button", { name: "Withdraw" }).click();
  await inv.getByRole("button", { name: "Yes, withdraw" }).click(); // the second press runs it
  await saved(page, "Invitation withdrawn; the link no longer works.");

  // the password: the new one signs in, the old one no longer does
  const pw2 = "another-long-password-2";
  await page.goto("/settings#security");
  await page.getByLabel("Current password").fill(m.password);
  await page.getByLabel("New password").fill(pw2);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText(/password/i).first()).toBeVisible();
  const tryIn = async (email: string, pw: string) => {
    const p = await (await context(browser)).newPage();
    await p.goto("/enter"); await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill(pw);
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.waitForLoadState("networkidle");
    const inside = !/\/enter/.test(new URL(p.url()).pathname);
    await p.close();
    return inside;
  };
  expect(await tryIn(m.email, m.password)).toBe(false);
  expect(await tryIn(m.email, pw2)).toBe(true);

  // the email: a code to the new address, then it signs in
  const email2 = `new-${m.email}`;
  await page.goto("/settings#account");
  await acc.getByLabel("New email").fill(email2);
  await acc.getByLabel("Your password").fill(pw2);
  await acc.getByRole("button", { name: "Change email" }).click();
  await expect(acc.getByLabel("Code sent to the new address")).toBeVisible();
  await acc.getByLabel("Code sent to the new address").fill(await lastCode(email2, "change_email"));
  await acc.getByRole("button", { name: "Confirm new address" }).click();
  await page.goto("/settings#account");
  await expect(page.getByText(email2).first()).toBeVisible();
  expect(await tryIn(email2, pw2)).toBe(true);

  // closing the account is asked for, then cancelled
  await page.goto("/settings#privacy");
  await page.getByLabel("Your password").last().fill(pw2);
  await page.getByLabel('Type "delete my account"').fill("delete my account");
  await page.getByRole("button", { name: "Close my account" }).click();
  await page.goto("/settings#privacy");
  await expect(page.getByText(/Closing on \d{4}-\d{2}-\d{2}/)).toBeVisible(); // in the member's date format
  await page.getByText(/Closing on/).getByRole("button", { name: "Cancel" }).click();
  await page.goto("/settings#privacy");
  await expect(page.getByRole("button", { name: "Close my account" })).toBeVisible();
});
