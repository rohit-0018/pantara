// Sign-in with a provider, end to end in a browser, against the stand-in consent form (LOGIN_TEST_PROVIDER; design/07 §Sign-in with a provider).
import { test, expect, type Page } from "@playwright/test";
import { mailsTo } from "./db";

const stamp = Date.now().toString(36).slice(-6);
const ada = { sub: `g-${stamp}`, email: `ada-${stamp}@journey.test`, name: "Ada Okafor", handle: `ada-${stamp}` };

test.describe.configure({ mode: "serial" });

/** The provider's screen: who signs in, then Allow (or Cancel). */
async function consent(page: Page, who: { sub: string; email: string; name: string }, opts: { deny?: boolean } = {}) {
  await expect(page).toHaveURL(/\/api\/auth\/test-consent/);
  await page.getByLabel("Subject").fill(who.sub);
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Name").fill(who.name);
  await page.getByRole("button", { name: opts.deny ? "Cancel" : "Allow" }).click();
}

test("join with Google: no password, the address confirmed at once, signed in", async ({ page }) => {
  await page.goto("/join");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await consent(page, ada);
  await expect(page).toHaveURL(/\/join\?via=1/);
  await expect(page.getByText(`Joining with Google as ${ada.email}`)).toBeVisible();
  await expect(page.getByLabel("Password")).toHaveCount(0);
  const personHandle = `u-${ada.handle}`.slice(0, 30);
  await page.getByLabel(/username|handle/i).fill(personHandle);
  await page.getByRole("checkbox", { name: /I have read and accept/ }).check();
  await page.getByRole("button", { name: "Join Pantara" }).click();
  await expect(page).not.toHaveURL(/\/(join|verify)/);

  await page.goto("/start?step=who");
  await page.getByLabel(/A company, I'm setting it up/i).check();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/\/start\?step=company/);
  await page.getByLabel("Company name").fill(`Okafor Audits ${stamp}`);
  await page.getByLabel("Company handle").fill(ada.handle);
  await page.getByRole("button", { name: "Create company" }).click();

  await expect(page.getByText("Confirm your email to act")).toHaveCount(0);
  expect(await mailsTo(ada.email)).not.toContain("verify-code");
});

test("sign out, then back in with the same Google account in one click", async ({ page }) => {
  await page.goto("/enter");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await consent(page, { ...ada, email: `changed-${stamp}@journey.test` }); // the subject names the account, not the address
  await expect(page).not.toHaveURL(/\/enter/);
  await page.goto("/settings#security");
  await expect(page.getByRole("heading", { name: "Connected logins" })).toBeVisible(); // also a row on Your preferences
  await expect(page.getByText(new RegExp(`${ada.email} · since`))).toBeVisible();
  await expect(page.getByText("Your account has no password.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Change password" })).toHaveCount(0);
});

test("connect Microsoft from Settings, then disconnect Google; the last way in stays", async ({ page }) => {
  await page.goto("/enter");
  await page.getByRole("link", { name: "Continue with Google" }).click();
  await consent(page, ada);
  await page.goto("/settings#security");
  const ms = page.locator("li", { hasText: "Microsoft" });
  await ms.getByRole("link", { name: "Connect" }).click();
  await consent(page, { sub: `ms-${stamp}`, email: `ada-${stamp}@outlook.journey.test`, name: ada.name });
  await expect(page).toHaveURL(/\/settings\?login=connected&provider=microsoft/);
  await expect(page.getByText("Microsoft connected. It signs you in from now on.")).toBeVisible();
  const google = page.locator("li", { hasText: "Google" });
  await google.getByRole("button", { name: "Disconnect" }).click();
  await google.getByRole("button", { name: "Disconnect" }).click(); // the second press runs it
  await expect(page.locator("li", { hasText: "Google" }).getByText("Not connected")).toBeVisible();
  // Microsoft is now the only way in: it cannot be disconnected
  const only = page.locator("li", { hasText: "Microsoft" });
  await only.getByRole("button", { name: "Disconnect" }).click();
  await only.getByRole("button", { name: "Disconnect" }).click();
  await expect(page.getByText(/Microsoft is your only way in/)).toBeVisible();
});

test("a cancelled provider sign-in says so on the sign-in page, and a forged return is refused", async ({ page, context }) => {
  await context.clearCookies();
  await page.goto("/enter");
  await page.getByRole("link", { name: "Continue with LinkedIn" }).click();
  await consent(page, { sub: "x", email: "x@journey.test", name: "X" }, { deny: true });
  await expect(page).toHaveURL(/\/enter\?login=cancelled/);
  await expect(page.getByText("LinkedIn sign-in was cancelled. Nothing changed.")).toBeVisible();
  // a return the browser did not start (no flow cookie) opens nothing
  await page.goto(`/api/auth/google/callback?state=forged&code=${Buffer.from(JSON.stringify({ sub: ada.sub, email: ada.email, verified: true })).toString("base64url")}`);
  await expect(page).toHaveURL(/\/enter\?login=expired/);
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/enter\?to=/);
});
