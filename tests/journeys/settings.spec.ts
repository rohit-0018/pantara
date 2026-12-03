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
  // each saves the moment it changes (Settings revamp): no Save button
  await page.goto("/settings#display");
  const disp = page.locator("section#display");
  for (const [label, v] of [["Timezone", "America/New_York"], ["Currency", "USD"], ["Date format", "yyyy-MM-dd"]] as const) {
    const form = disp.locator("form", { has: page.getByLabel(label) });
    await form.getByLabel(label).selectOption(v);
    await expect(form.locator("[aria-live]")).toContainText("Saved");
  }
  await expect(disp.getByLabel("Date format").locator("option", { hasText: "dd MMM" })).toHaveCount(0);
  await expect(disp.getByLabel("Timezone").locator("option", { hasText: "America/" })).toHaveCount(0); // places, not ids
  const country = disp.locator("form", { has: page.getByLabel("Country") });
  await country.getByLabel("Country").selectOption("Singapore"); // picked from a list and saved as it changes, like the rest
  await expect(country.locator("[aria-live]")).toContainText("Saved");
  const acc = page.locator("section#account");
  await page.goto("/settings#preferences");
  const prefs = page.locator("details#preferences");
  for (const v of [/^New York · GMT-[45]$/, "USD · US dollar"]) await expect(prefs.getByText(v)).toBeVisible(); // the zone as a place and its offset, never its id
  await expect(prefs.getByText(/^\d{4}-\d{2}-\d{2}$/)).toBeVisible(); // the format read as a date, never as its pattern
  await page.goto("/jobs/new");
  await expect(page.locator('select[name="currency"]')).toHaveValue("USD"); // a new job is in the member's currency
  await page.goto("/settings#security");
  await expect(page.locator("section#sessions").getByText(/\d{4}-\d{2}-\d{2}/).first()).toBeVisible(); // dates in the chosen format

  // the profile
  await page.goto("/settings#account");
  await acc.getByLabel("Headline").fill("Rollups, shipped on a date");
  await acc.getByRole("button", { name: "Save profile" }).click();
  await saved(page, "Your profile is updated.");
  await expect(page).toHaveURL(/#account$/);
  // a full reload, not a hash change: the address already read #account, so the line above never waited for the act's own push, and a
  // push landing after the next hash change took the page back off the company tab
  await page.reload();
  await expect(acc.getByLabel("Headline")).toHaveValue("Rollups, shipped on a date");

  // the company: its trade is on the record, and off the directory it is not found
  await page.goto("/settings#company");
  const co = page.locator("section#company");
  await co.getByLabel("Trade", { exact: true }).fill("Rollup engineering");
  await co.getByLabel("Location").fill("Lisbon");
  await co.getByRole("button", { name: "Save company" }).click();
  await saved(page, /^Saved\.$/);
  await page.goto(`/record/${m.handle}`);
  await expect(page.getByText("Rollup engineering").first()).toBeVisible();
  await page.goto("/settings#company");
  await co.getByRole("switch", { name: /Listed in the directory/ }).uncheck();
  await co.getByRole("button", { name: "Save company" }).click();
  await saved(page, /^Saved\.$/);
  await page.goto("/settings#preferences");
  await expect(prefs.getByText("Listed in the company directory").locator("xpath=..").getByText("No", { exact: true })).toBeVisible();

  // fields, kept on reload
  await page.goto("/settings#company");
  await co.locator('label:has(input[name="worked"])').first().click(); // a chip that saves as it changes
  await expect(co.locator('form:has(input[name="worked"]) [aria-live]')).toContainText("Saved");
  await page.goto("/settings#company");
  await expect(co.locator('input[name="worked"]').first()).toBeChecked();

  // the handle: the new address opens the record, and the old one sends there
  const next = `${m.handle}-x`.slice(0, 30);
  await page.goto("/settings#company");
  await co.getByLabel(/^Handle/).fill(next);
  await co.getByRole("button", { name: "Change handle" }).click();
  await expect(page.getByText(new RegExp(next)).first()).toBeVisible();
  await page.goto(`/record/${m.handle}`);
  await expect(page).toHaveURL(new RegExp(`/record/${next}`));

  // privacy and measurement, read back in the list
  // each saves the moment it changes, and says so beside it
  await page.goto("/settings#privacy");
  const priv = page.locator("section#privacy");
  await priv.getByRole("radio", { name: "Companies I have worked with" }).check();
  await expect(priv.locator('form:has(input[name="contactRule"]) [aria-live]')).toContainText("Saved");
  await priv.getByRole("switch", { name: /analytics/ }).check();
  await expect(priv.locator('form:has(input[value="analytics"]) [aria-live]')).toContainText("Saved");
  await priv.getByRole("switch", { name: /product news/ }).check();
  await expect(priv.locator('form:has(input[value="product_mail"]) [aria-live]')).toContainText("Saved");
  await page.reload();
  await expect(priv.getByRole("switch", { name: /analytics/ })).toBeChecked();
  await page.goto("/settings#preferences");
  const row = (what: string) => prefs.getByText(what, { exact: true }).locator("xpath=..");
  await expect(row("Who may write to you").getByText("Only companies you have worked with")).toBeVisible();
  await expect(row("Non-essential analytics").getByText("On", { exact: true })).toBeVisible();
  await expect(row("Product news by email").getByText("On", { exact: true })).toBeVisible();

  // an invitation, then withdrawn (People has its own tab since the revamp)
  await page.goto("/settings#people");
  const invitee = `inv-${m.handle}@journey.test`;
  await page.getByLabel("Colleague's email").fill(invitee);
  await page.getByRole("button", { name: "Invite" }).click();
  await saved(page, `Invitation sent to ${invitee} as manager. It works for 7 days.`);
  await page.goto("/settings#people");
  const inv = page.getByText(invitee).locator("xpath=ancestor::div[1]");
  await inv.getByRole("button", { name: "Withdraw" }).click();
  await inv.getByRole("button", { name: "Yes, withdraw" }).click(); // the second press runs it
  await saved(page, "Invitation withdrawn; the link no longer works.");

  // the password: the new one signs in, the old one no longer does
  const pw2 = "another-long-password-2";
  await page.goto("/settings#security");
  await page.getByText("Change your password").click(); // the row opens in place
  await page.getByLabel("Current password").fill(m.password);
  await page.getByLabel("New password").fill(pw2);
  await page.getByRole("button", { name: "Change password" }).click();
  await saved(page, "Password changed. Every other device was signed out."); // the act's own sentence, not any text with "password" in it
  const tryIn = async (email: string, pw: string) => {
    const p = await (await context(browser)).newPage();
    await p.goto("/enter"); await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill(pw);
    await p.getByRole("button", { name: "Sign in" }).click();
    // wait for the answer itself: in, or the form's sentence. networkidle had already fired after goto, so it returned at once and on CI
    // (slower password hashing) read /enter before the sign-in came back (main CI 2026-12-01..03, the POST still pending in the trace)
    const inside = await Promise.race([
      p.waitForURL((u) => !/^\/enter/.test(u.pathname), { timeout: 20_000 }).then(() => true),
      p.locator("form p[aria-live]").filter({ hasText: /\S/ }).waitFor({ timeout: 20_000 }).then(() => false),
    ]);
    await p.close();
    return inside;
  };
  expect(await tryIn(m.email, m.password)).toBe(false);
  expect(await tryIn(m.email, pw2)).toBe(true);

  // the email: a code to the new address, then it signs in
  const email2 = `new-${m.email}`;
  await page.goto("/settings#account");
  await acc.getByText("Change your address").click(); // the email row opens in place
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
