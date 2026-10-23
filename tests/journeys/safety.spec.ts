// Trust & Safety (pantara1 /trust): a member opens the place, reads its rules, reports another company by handle, and follows the report there.
import { test, expect } from "@playwright/test";
import { member, join, context } from "./helpers";

test("Trust & Safety: report somebody by handle, then see it under the reports you filed", async ({ browser }) => {
  const a = member("tsa"), b = member("tsb");
  const ca = await context(browser), cb = await context(browser);
  const pa = await ca.newPage(), pb = await cb.newPage();
  await join(pb, b);
  await join(pa, a);

  await pa.goto("/trust");
  await expect(pa.getByRole("heading", { name: "Two things a machine never decides here" })).toBeVisible();
  await expect(pa.getByRole("heading", { name: "Confirming is not a favour you can trade" })).toBeVisible();
  await expect(pa.getByText("No disputes")).toBeVisible();
  await expect(pa.getByText("No reports", { exact: true })).toBeVisible();

  await pa.getByLabel("Their handle").fill("nobody-has-this-handle");
  await pa.getByLabel("What happened").fill("Asked us to pay outside Pantara.");
  await pa.getByRole("button", { name: "File the report" }).click();
  await expect(pa.getByText(/No company answers to that handle/)).toBeVisible();

  await pa.getByLabel("Their handle").fill(`@${b.handle}`);
  await pa.getByRole("button", { name: "File the report" }).click();
  const filed = pa.locator("#reports");
  await expect(filed.getByRole("link", { name: b.company })).toBeVisible();
  await expect(filed.getByText("Open", { exact: true })).toBeVisible();
  await ca.close(); await cb.close();
});
