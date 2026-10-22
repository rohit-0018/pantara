// Shared journey steps: join (and confirm the mailed code), sign in, an operator passing an identity check.
import { expect, type Page } from "@playwright/test";
import { lastCode } from "./db";
import { OPERATOR } from "./fixtures";

export type Member = { email: string; password: string; handle: string; company: string };

export function member(prefix: string): Member {
  const stamp = `${prefix}-${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`;
  return { email: `${stamp}@journey.test`, password: "a-long-enough-password-1", handle: stamp, company: `${prefix} Co ${stamp.slice(-8)}` }; // a name of its own: one that reads the same as another company is refused (25 I-1)
}

export async function join(page: Page, m: Member) {
  await page.goto("/join");
  await page.getByLabel("Your name").fill(`${m.company} Person`);
  const personHandle = `u-${m.handle}`.slice(0, 30);
  await page.getByLabel(/username|handle/i).fill(personHandle);
  await page.getByLabel("Email").fill(m.email);
  await page.getByLabel("Password").fill(m.password);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).toHaveURL(/\/verify/);
  await page.getByLabel(/code/i).fill(await lastCode(m.email));
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL(/\/start/);
  if (!page.url().includes("step=who")) {
    await page.goto("/start?step=who");
  }
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(m.company);
  await page.getByLabel("Company handle").fill(m.handle);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);
  await page.goto("/");
  await expect(page.getByText(`You are in ${m.company}`)).toBeVisible();
}

let ipN = 10;
/** A browser context with its own client address, so per-IP rate limits (join: 5 an hour) never couple journeys. */
export async function context(browser: import("@playwright/test").Browser) {
  return browser.newContext({ extraHTTPHeaders: { "x-real-ip": `10.7.${Math.floor(ipN / 250)}.${(ipN++ % 250) + 1}` } });
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/enter");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/enter$/);
}

/** The member starts the identity check; the operator records it passed (SCOPE p4: identity before work). */
export async function passIdentity(memberPage: Page, opsPage: Page, email: string) {
  await memberPage.goto("/settings#verification"); // the tab that holds the identity check
  // the label's element also holds the state pill once a check exists, so the card is found by a contains-match, never an exact one
  const cardOf = () => memberPage.locator("section#verification").getByText("Identity check").first().locator("xpath=ancestor::*[contains(@class,'py-3')][1]");
  await cardOf().getByRole("button", { name: "Start" }).click();
  await expect(memberPage.getByText(/started/i).first()).toBeVisible({ timeout: 20_000 }); // the act's sentence or the pill, whichever lands first
  await memberPage.reload();
  await expect(cardOf().getByText(/^Started$/).first()).toBeVisible({ timeout: 20_000 }); // the state pill after the page's own refresh
  await signIn(opsPage, OPERATOR.email, OPERATOR.password);
  await opsPage.goto("/ops/checks");
  const row = opsPage.getByText(email).first().locator("xpath=ancestor::*[contains(@class,'py-3')][1]");
  await row.getByRole("button", { name: "Record passed" }).click();
  await expect(opsPage.getByText(new RegExp(`Identity check · .*${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.* · passed by`))).toBeVisible();
}
