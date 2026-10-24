// A file picked or uploaded by mistake can be removed; saving is as it was (a second CV adds a second document).
import { test, expect, type Locator } from "@playwright/test";
import { context, member } from "./helpers";
import { lastCode } from "./db";

const pdf = (name: string, extra = "") => ({ name, mimeType: "application/pdf", buffer: Buffer.from(`%PDF-1.4\n${extra}${"x".repeat(64)}`) });

/** A file dropped onto the field's middle, as from the desktop: it lands in the native input, which lies over the whole field. */
async function drop(field: Locator, name: string) {
  await field.scrollIntoViewIfNeeded();
  const box = (await field.boundingBox())!;
  await field.page().evaluate(({ x, y, name }) => {
    const t = document.elementFromPoint(x, y) as HTMLInputElement;
    const dt = new DataTransfer(); dt.items.add(new File([`%PDF-1.4\n${"y".repeat(64)}`], name, { type: "application/pdf" }));
    t.files = dt.files; t.dispatchEvent(new Event("change", { bubbles: true }));
  }, { x: box.x + box.width / 2, y: box.y + box.height / 2, name });
}

test("the joining CV: a dropped file can be taken off, a second CV adds, each is removed with its file", async ({ browser }) => {
  const page = await (await context(browser)).newPage();
  const m = member("cv");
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

  const cv = page.locator('input[name="cv"]');
  await cv.scrollIntoViewIfNeeded();
  const hit = await cv.evaluate((i) => { const r = i.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === i; });
  expect(hit).toBe(true); // the field's middle is the native input, so a click or a drop reaches it
  await drop(cv, "wrong.pdf");
  expect(await cv.evaluate((i: HTMLInputElement) => i.files!.length)).toBe(1);
  await page.getByRole("button", { name: "Remove wrong.pdf", exact: true }).click();
  expect(await cv.evaluate((i: HTMLInputElement) => i.files!.length)).toBe(0);

  for (const [name, extra] of [["first.pdf", "1"], ["second.pdf", "2"]] as const) {
    await page.goto("/start?step=me");
    await cv.setInputFiles(pdf(name, extra));
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).not.toHaveURL(/step=me/);
  }
  await page.goto("/start?step=me");
  const saved = page.getByRole("dialog").getByRole("link", { name: "Your CV" });
  await expect(saved).toHaveCount(2); // as before this change: a second CV is a second document, nothing replaced
  await expect(page.getByText("CV", { exact: true })).toBeVisible();

  for (let left = 1; left >= 0; left--) {
    const href = (await saved.first().getAttribute("href"))!;
    await saved.first().locator("xpath=..").getByRole("button", { name: "Remove", exact: true }).click();
    await page.getByRole("button", { name: "Yes, remove" }).click();
    await expect(saved).toHaveCount(left);
    expect((await page.request.get(href)).status()).toBe(404);
  }
});
