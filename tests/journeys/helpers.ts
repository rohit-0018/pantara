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
  await page.getByLabel("Username").fill(m.handle);
  await page.getByLabel("Email").fill(m.email);
  await page.getByLabel("Password").fill(m.password);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).toHaveURL(/\/verify/);
  await page.getByLabel(/code/i).fill(await lastCode(m.email));
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL(/\/start$/); // the wizard opens on the required question (Rohit 2026-10-24)
  await setUp(page, { company: m.company, handle: m.handle });
}

/** Stage 3 after joining (Kirill 2026-10-21): "Just me" makes the person's own record at their @tag; otherwise a company they own. The
 *  wizard holds every member page until it is finished or skipped (Rohit 2026-10-24), so the optional questions are skipped here. */
export async function setUp(page: Page, as: "me" | { company: string; handle: string }) {
  await page.goto("/start?step=who");
  if (as === "me") {
    await page.getByRole("radio", { name: /Just me/ }).check();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/start\?step=me/);
  } else {
    await page.getByRole("radio", { name: /I'm setting it up/ }).check();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/start\?step=company/);
    await page.getByLabel("Company name").fill(as.company);
    await page.getByLabel("Handle").fill(as.handle);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/start\?step=intent/);
  }
  await page.getByRole("button", { name: "Skip the rest for now" }).click();
  await expect(page).toHaveURL(/\/$/);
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
  await expect(cardOf().getByText(/^Under review$/).first()).toBeVisible({ timeout: 20_000 }); // the state pill after the page's own refresh, in words
  await signIn(opsPage, OPERATOR.email, OPERATOR.password);
  await opsPage.goto("/ops/checks");
  const row = opsPage.getByText(email).first().locator("xpath=ancestor::*[contains(@class,'py-3')][1]");
  await row.getByRole("button", { name: "Record passed" }).click();
  await expect(opsPage.getByText(new RegExp(`Identity check · .*${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.* · passed by`))).toBeVisible();
}

/** The screen as it settles, for axe: not mid-entrance, where a fade read half-way through fails contrast the settled screen passes.
 *  First what React streamed is revealed (a route with loading.tsx sends its content hidden and moves it into place a moment after `load`;
 *  moved, a page starts its entrance and the Market's posts their scroll-driven pass again, so a cancel made before it missed them: in CI
 *  axe read the Market's lower posts at half light, 2026-11-24). Then the scroll-driven animations (.scroll-rise, the feed's .feed-3d pass)
 *  are cancelled, since they end only when a reader scrolls a card through the screen and each card is judged as it reads in the middle of
 *  it; an entrance gets 3s at most, endless loops are left running; and the cancel runs once more for anything that arrived meanwhile. */
export async function settleForAxe(page: Page) {
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"], template[id^="B:"]'), null, { timeout: 10_000 }).catch(() => {});
  const cancelScrollDriven = () => page.evaluate(() => { for (const x of document.getAnimations()) if (!(x.timeline instanceof DocumentTimeline)) x.cancel(); });
  await cancelScrollDriven();
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((x) => x.effect?.getTiming().iterations !== Infinity).map((x) => x.finished.catch(() => null))), new Promise((r) => setTimeout(r, 3000))]));
  await cancelScrollDriven();
}
