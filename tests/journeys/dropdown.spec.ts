// The one dropdown (design/11): the mouse or the keyboard opens our list, touch keeps the native picker, and a pick saves like a native change.
import { test, expect, type Page, type Locator } from "@playwright/test";
import { context, join, member } from "./helpers";
import { lastCode } from "./db";

/** The panel opens just under (or over) its select, wherever the select sits: a page, or the wizard's blurred backdrop. */
async function under(page: Page, select: Locator) {
  await expect(async () => { // retried: a wizard step slides in for 360ms before it settles
    const s = (await select.boundingBox())!, p = (await page.locator("[role=listbox]").locator("xpath=..").boundingBox())!;
    const gap = p.y >= s.y ? p.y - (s.y + s.height) : s.y - (p.y + p.height);
    expect(Math.abs(gap - 4)).toBeLessThan(2);
    expect(Math.abs(p.x - s.x)).toBeLessThan(2);
  }).toPass({ timeout: 3000 });
}

test("a dropdown opens our list, the keyboard drives it, and a pick saves", async ({ browser }) => {
  const page = await (await context(browser)).newPage();
  await join(page, member("drop"));
  // the borders below are the light theme's literal colours: every page wears the night by default since 2026-11-18, so this reads in light
  await page.evaluate(() => { document.cookie = "pantara-night=off; path=/; samesite=lax"; });
  await page.goto("/settings#display");
  const form = page.locator("section#display form", { has: page.getByLabel("Currency") });
  const select = form.getByLabel("Currency");
  const list = page.getByRole("listbox", { name: "Currency" });
  // the #display jump scrolls smoothly; a click mid-scroll opens the list and the select moving under it closes it again (as it should)
  await page.waitForFunction(() => new Promise<boolean>((r) => { const y = window.scrollY; setTimeout(() => r(window.scrollY === y), 200); }));

  await select.click();
  await expect(list).toBeVisible();
  await under(page, select);
  await expect(select).toHaveCSS("border-color", "rgb(27, 20, 32)"); // open: the ink border
  await page.keyboard.press("Escape");
  await select.blur();
  await expect(select).toHaveCSS("border-color", "rgb(155, 146, 159)"); // closed and away: the field border, as every input
  await expect(list).toHaveCount(0);
  await select.click();
  await select.click(); // the box again closes it
  await expect(list).toHaveCount(0);

  await select.focus(); // the keyboard opens the same list, and opening it changes nothing
  const kept = await select.inputValue();
  await page.keyboard.press("ArrowDown");
  await expect(list).toBeVisible();
  await expect(select).toHaveValue(kept);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(select).toBeFocused();

  const before = await select.inputValue();
  await select.click();
  await list.getByRole("option", { selected: false }).first().click();
  await expect(list).toHaveCount(0);
  await expect(select).not.toHaveValue(before);
  await expect(form.locator("[aria-live]")).toContainText("Saved");

  const last = (await select.inputValue()) !== "USDC"; // CURRENCIES ends with USDC (src/core/money.ts)
  await select.click();
  await page.keyboard.press(last ? "End" : "Home");
  await page.keyboard.press("ArrowUp"); // stays put at the top; at the end, moves to USD
  if (last) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(list).toHaveCount(0);
  await expect(select).toHaveValue(last ? "USDC" : "GBP");

  const zoneForm = page.locator("section#display form", { has: page.getByLabel("Timezone") }); // a long list opens with a search box
  await zoneForm.getByLabel("Timezone").click();
  await page.keyboard.type("kolk");
  const zones = page.getByRole("listbox", { name: "Timezone" });
  await expect(zones.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(zones).toHaveCount(0);
  await expect(zoneForm.getByLabel("Timezone")).toHaveValue("Asia/Kolkata");
  await expect(zoneForm.locator("[aria-live]")).toContainText("Saved");
  await zoneForm.getByLabel("Timezone").focus();
  await page.keyboard.press("z"); // typing on a long list opens it with that letter in the search box
  await page.keyboard.type("zzz");
  await expect(zones.getByText("Nothing matches")).toBeVisible();
  await page.keyboard.press("Enter"); // nothing to pick: nothing changes
  await expect(zones).toBeVisible();
  await expect(zoneForm.getByLabel("Timezone")).toHaveValue("Asia/Kolkata");
  await page.keyboard.press("Escape");

  await page.goto("/jobs/new"); // a controlled pair: the field narrows the job types; every field is open (2026-11-07, work of any kind)
  const field = page.locator('select[name="fieldId"]');
  await field.click();
  const fields = page.getByRole("listbox", { name: "Field" });
  await expect(fields.getByRole("option", { name: /not open yet/ })).toHaveCount(0);
  await expect(fields.getByRole("option", { name: /Other work/ })).toHaveCount(1);
  await expect(field).toHaveValue("");
  await fields.getByRole("option", { name: "Protocol", exact: false }).first().click();
  await expect(field).not.toHaveValue("");
  await expect(page.locator('select[name="jobTypeCode"] option')).not.toHaveCount(1);
});

test("inside the joining wizard the list is the wizard's, and Tab from its search box stays in the wizard", async ({ browser }) => {
  const page = await (await context(browser)).newPage();
  const m = member("dropw");
  await page.goto("/join");
  await page.getByLabel("Your name").fill(`${m.company} Person`);
  await page.getByLabel("Username").fill(m.handle);
  await page.getByLabel("Email").fill(m.email);
  await page.getByLabel("Password").fill(m.password);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await page.getByLabel(/code/i).fill(await lastCode(m.email));
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.getByRole("radio", { name: /Just me/ }).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/step=me/);

  const wizard = page.getByRole("dialog");
  await page.locator('select[name="timezone"]').focus();
  await page.keyboard.press("ArrowDown");
  await expect(wizard.getByRole("listbox")).toBeVisible(); // in the modal, not the page behind it
  await under(page, page.locator('select[name="timezone"]'));
  await expect(wizard.getByRole("combobox", { name: /^Search/ })).toBeFocused();
  await page.keyboard.type("kolk");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.locator('input[name="headline"]')).toBeFocused(); // the field after the select, not the end of the page
  await expect(page).toHaveURL(/step=me/);

  await page.locator('select[name="country"]').focus(); // a hidden option is the box's placeholder, never a choice in the list
  await page.keyboard.press("ArrowDown");
  await expect(wizard.getByRole("option", { name: "Choose your country" })).toHaveCount(0);
  await expect(wizard.getByRole("option").first()).toHaveText("Afghanistan");
  await page.keyboard.press("Escape");
});

test("on a touch screen the phone's own picker opens, not our list", async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1200, height: 900 } }); // a touch screen wide enough to show the filters
  const page = await ctx.newPage();
  await page.goto("/directory?score=20");
  await page.getByRole("button", { name: /^Filters/ }).tap(); // the filters live in a modal behind one button (2026-11-25)
  const score = page.getByLabel("Score at least");
  await score.tap();
  await page.waitForTimeout(300);
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await ctx.close();
});
