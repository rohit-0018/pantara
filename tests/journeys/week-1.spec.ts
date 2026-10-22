// design/walkthroughs/week-1.md as a script. Runs on an empty, system-seeded database.
import { test, expect } from "@playwright/test";
import { PUBLIC_ROUTES } from "../../src/core/public-routes";
import { lastCode, mailsTo } from "./db";
import { OPERATOR } from "./fixtures";
import { signIn } from "./helpers";

const stamp = Date.now().toString(36).slice(-6);
const member = { email: `ines-${stamp}@journey.test`, password: "a-long-enough-password-1", handle: `ines-${stamp}`, company: "Ines Studio" };

test.describe.configure({ mode: "serial" });

test("empty database: every public route renders without a fault code; gated routes send a stranger to /enter with a return address", async ({ page }) => {
  // @spec §Platform · 1, U1; §Signed out · U1, U5; §Security · U2
  const pages = PUBLIC_ROUTES.filter((r) => !r.endsWith("/") && !r.startsWith("/api") && !r.startsWith("/opengraph") && r !== "/icon.svg");
  for (const p of pages) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    if (!p.endsWith(".txt") && !p.endsWith(".xml")) await expect(page.locator("body"), p).not.toContainText("Something on this page failed");
  }
  await page.goto("/");
  await expect(page).toHaveURL(/\/welcome$/); // the root is the welcome for a stranger, not a sign-in form (walkthrough B13)
  // the fields say what they are, and the count is the tiles shown, not a number typed into the page (client call 2026-10-19, item 2)
  await expect(page.getByText(/A field is a family of work/)).toBeVisible();
  const fieldsShown = page.getByRole("group", { name: "Fields" });
  await expect(fieldsShown.locator(":scope > *")).toHaveCount(12);
  await expect(page.getByRole("heading", { name: /Twelve fields/ })).toBeVisible();
  await expect(fieldsShown.getByRole("link", { name: /Protocol Engineering/ }).getByText(/kinds of job:/)).toBeVisible();
  // a field not open for posting says so and is not a link into a market where nothing can be posted
  await expect(fieldsShown.getByRole("link", { name: /Compliance/ })).toHaveCount(0);
  await expect(fieldsShown.getByText("Compliance", { exact: true }).locator("..").getByText("Not open for posting yet")).toBeVisible();
  for (const p of ["/settings", "/notifications", "/ops/faults"]) {
    await page.goto(p);
    await expect(page).toHaveURL(new RegExp(`/enter\\?to=${encodeURIComponent(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  }
  const rec = await page.goto("/record/nobody-here");
  expect(rec?.status()).toBe(404);
});

test("join, confirm the email from the mailed code, see settings", async ({ page }) => {
  // @spec §Account · 1, 2; §Terms · 1
  await page.goto("/join");
  await page.getByLabel("Your name").fill(`${member.company} Person`);
  await page.getByLabel(/username|handle/i).fill(member.handle);
  await page.getByLabel("Email").fill(member.email);
  await page.getByLabel("Password").fill(member.password);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).toHaveURL(/\/verify/);
  await expect(page.getByText("Confirm your email to act")).toBeVisible();
  const code = await lastCode(member.email);
  await page.getByLabel(/code/i).fill(code);
  await page.getByRole("button", { name: "Confirm" }).click();

  await expect(page).toHaveURL(/\/start/);
  if (!page.url().includes("step=who")) {
    await page.goto("/start?step=who");
  }
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(member.company);
  await page.getByLabel("Company handle").fill(member.handle);
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/start\?step=work/);
  await page.goto("/");
  await expect(page.getByText("Confirm your email to act")).toHaveCount(0);
  await page.goto("/settings#people");
  // a colleague is invited with a role from the people section (SCOPE week 1: several people and roles)
  await page.getByLabel("Colleague's email").fill("colleague@example.test");
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(/Invitation sent to colleague@example.test as (viewer|manager|owner)/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByText(`@${member.handle}`).filter({ visible: true }).first()).toBeVisible(); // the band names the company you act as by its handle
  await page.goto("/promises");
  await expect(page.getByText(/You accepted version/)).toBeVisible();
});

test("a member gets 404 at every operator address", async ({ page }) => {
  // @spec §Administration · 8, U6
  await signIn(page, member.email, member.password);
  for (const p of ["/ops", "/ops/faults", "/ops/members", "/ops/platform"]) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(404);
  }
});

test("identity check: the member starts it, the operator records it, the member is told", async ({ browser }) => {
  // @spec §Account · 11, U4; §Notifications · 1
  const me = await browser.newContext(); const ops = await browser.newContext();
  const mine = await me.newPage(); const theirs = await ops.newPage();
  await signIn(mine, member.email, member.password);
  await mine.goto("/settings#verification");
  const card = mine.locator("section#verification").getByText("Identity check", { exact: true }).locator("xpath=ancestor::*[contains(@class,'py-3')][1]");
  await card.getByRole("button", { name: "Start" }).click();
  await expect(card.getByText("started")).toBeVisible({ timeout: 20_000 });

  await signIn(theirs, OPERATOR.email, OPERATOR.password);
  await theirs.goto("/ops/checks");
  await expect(theirs.getByText(member.email).first()).toBeVisible();
  await theirs.getByRole("button", { name: "Record passed" }).first().click();
  await expect(theirs.getByText(/Identity check · .* · passed by ops@journey.test/)).toBeVisible();
  await theirs.goto("/ops/audit");
  await expect(theirs.getByText("Recorded a check").first()).toBeVisible(); // the audit names the act in words (26 V-21)

  await mine.goto("/notifications");
  await expect(mine.getByText("Identity check passed")).toBeVisible();
  await mine.goto("/settings#verification");
  await expect(mine.locator("section#verification").getByText(/passed on .* by a named member of Pantara.s staff, check C-/i)).toBeVisible();
  expect(await mailsTo(member.email)).toContain("notification");
  await me.close(); await ops.close();
});

test("help: a ticket gets a reference, a receipt, and shows up for the member and the operator", async ({ browser }) => {
  // @spec §Help and support · 2, 3, 4, U1
  const me = await browser.newContext(); const ops = await browser.newContext();
  const mine = await me.newPage(); const theirs = await ops.newPage();
  await signIn(mine, member.email, member.password);
  await mine.goto("/help?fault=PT-ABCDEF");
  await expect(mine.getByLabel(/Fault code/)).toHaveValue("PT-ABCDEF");
  await mine.getByLabel("What is it about").fill("Record page");
  await mine.getByLabel("What happened").fill("The record page showed a fault code and then loaded fine.");
  await mine.getByRole("button", { name: "Send" }).click();
  await expect(mine.getByText(/Your reference is S-\d{5}/)).toBeVisible();
  await mine.reload();
  await expect(mine.getByText(/S-\d{5} · Record page/)).toBeVisible();
  expect(await mailsTo(member.email)).toContain("ticket-receipt");

  await signIn(theirs, OPERATOR.email, OPERATOR.password);
  await theirs.goto("/ops/tickets");
  await expect(theirs.getByText("Record page", { exact: true })).toBeVisible();
  await theirs.getByLabel("Answer").first().fill("Thanks, that one is cleared.");
  await theirs.getByRole("button", { name: "Send answer" }).first().click();
  // the open queue refreshes without it; it sits under "answered"
  await expect(theirs.getByText("Queue empty")).toBeVisible();
  await theirs.goto("/ops/tickets?state=answered");
  await expect(theirs.getByText("Record page", { exact: true })).toBeVisible();
  expect(await mailsTo(member.email)).toContain("ticket-answer");
  await me.close(); await ops.close();
});

test("sessions: a second device shows up and can be ended from the first", async ({ browser }) => {
  // @spec §Account · 7, U1
  const a = await browser.newContext(); const b = await browser.newContext();
  const pa = await a.newPage(); const pb = await b.newPage();
  await signIn(pa, member.email, member.password);
  await signIn(pb, member.email, member.password);
  await pa.goto("/settings#sessions");
  const sessions = pa.locator("section#sessions");
  await expect(sessions.getByRole("button", { name: "End" }).first()).toBeVisible();
  await expect(sessions.getByText("this device")).toHaveCount(1);
  await pa.getByRole("button", { name: "Sign every other device out" }).click();
  await expect(sessions.getByRole("button", { name: "End" })).toHaveCount(0);
  await expect(sessions.getByText("this device")).toHaveCount(1);
  await pb.goto("/settings");
  await expect(pb).toHaveURL(/\/enter/);
  await a.close(); await b.close();
});
