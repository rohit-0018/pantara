// The second factor in a browser: turned on from Settings with a real authenticator code, then asked for at sign-in, a wrong code
// refused, the right one let in, and a recovery code working once.
import { test, expect } from "@playwright/test";
import { TOTP } from "otpauth";
import { context, join, member } from "./helpers";

test("second factor: on from Settings, asked at sign-in, a recovery code works once", async ({ browser }) => {
  const m = member("tfa");
  const page = await (await context(browser)).newPage();
  await join(page, m);
  await page.goto("/settings#security");
  const sec = page.locator("section#security");
  await sec.getByRole("button", { name: "Turn on a second factor" }).click();
  const secret = (await sec.locator(".select-all").textContent())!.trim();
  const totp = new TOTP({ secret, digits: 6, period: 30 });
  await sec.getByLabel("Six digits it shows").fill(totp.generate());
  await sec.getByLabel("Your password").fill(m.password);
  await sec.getByRole("button", { name: "Confirm" }).click();
  await expect(sec.getByText("Recovery codes")).toBeVisible();
  const codes = await sec.getByRole("list", { name: "Recovery codes" }).getByRole("listitem").allTextContents(); // named, not found by a font (no monospace since 2026-11-27)
  expect(codes).toHaveLength(10);

  // a new device: the password alone is not enough
  const enter = async () => {
    const p = await (await context(browser)).newPage();
    await p.goto("/enter");
    await p.getByLabel("Email").fill(m.email);
    await p.getByLabel("Password").fill(m.password);
    await p.getByRole("button", { name: "Sign in" }).click();
    await expect(p).toHaveURL(/\/enter\/second/);
    return p;
  };
  const b = await enter();
  const right = totp.generate();
  await b.getByLabel("Authenticator code").fill(right === "000000" ? "111111" : String((Number(right) + 1) % 1_000_000).padStart(6, "0"));
  await b.getByRole("button", { name: "Continue" }).click();
  await expect(b.getByText(/not right/i)).toBeVisible();
  await b.getByLabel("Authenticator code").fill(totp.generate());
  await b.getByRole("button", { name: "Continue" }).click();
  await expect(b).not.toHaveURL(/\/enter/);

  // a lost authenticator: a recovery code lets in once
  const c = await enter();
  await c.getByText("Use a recovery code instead").click();
  await c.getByLabel("Recovery code").fill(codes[0]!);
  await c.getByRole("button", { name: "Continue" }).click();
  await expect(c).not.toHaveURL(/\/enter/);
  const d = await enter();
  await d.getByText("Use a recovery code instead").click();
  await d.getByLabel("Recovery code").fill(codes[0]!);
  await d.getByRole("button", { name: "Continue" }).click();
  await expect(d.getByText("That recovery code is not right or was already used.")).toBeVisible();
});
