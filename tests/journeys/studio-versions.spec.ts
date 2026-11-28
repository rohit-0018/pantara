// Versions of a conversation in the browser (design/31 G9, branching as in Claude): any message the member sent can be edited; the old one
// and what followed stay a version, and ‹ › under the message puts either back. Pantara's own rules answer here (no model key).
import { test, expect, type Page } from "@playwright/test";
import { member, join } from "./helpers";

async function send(page: Page, text: string) {
  await page.locator("#studio-box").fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 30_000 });
  await expect(page.locator("ol[aria-live=polite]").getByText(text, { exact: true })).toBeVisible();
  await page.waitForURL(/\/studio\?c=/); // the conversation's own address, drawn again under it, before anything else is typed
  await page.waitForLoadState("networkidle");
}

test("an earlier message is edited, the old version kept, and ‹ › switches between them", async ({ page }) => {
  // @spec design/31 G9
  const me = member("ver");
  await join(page, me);
  await page.goto("/studio?new=1");
  await send(page, "What does Pantara do?");
  await send(page, "How do credits work?");
  await page.reload(); // the turns as the server kept them, with their ids
  const chat = page.locator("ol[aria-live=polite]");
  // Edit on the first message, not only the last
  const first = chat.locator("li").filter({ hasText: "What does Pantara do?" }).first();
  await first.getByRole("button", { name: /Edit/ }).click();
  await expect(page.locator("#studio-box")).toHaveValue("What does Pantara do?");
  await page.locator("#studio-box").fill("What is the Market on Pantara?");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({ timeout: 30_000 });
  await page.reload();
  await expect(chat.getByText("What is the Market on Pantara?", { exact: true })).toBeVisible();
  await expect(chat.getByText("How do credits work?", { exact: true })).toHaveCount(0); // what followed went with the old version
  const versions = chat.getByRole("group", { name: "Versions of this message" });
  await expect(versions).toContainText("2 / 2");
  // back to the first version: both of its messages return
  await versions.getByRole("button", { name: "Previous version" }).click();
  await expect(chat.getByText("What does Pantara do?", { exact: true })).toBeVisible();
  await expect(chat.getByText("How do credits work?", { exact: true })).toBeVisible();
  await expect(chat.getByRole("group", { name: "Versions of this message" })).toContainText("1 / 2");
  await chat.getByRole("group", { name: "Versions of this message" }).getByRole("button", { name: "Next version" }).click();
  await expect(chat.getByText("What is the Market on Pantara?", { exact: true })).toBeVisible();
  await expect(chat.getByText("How do credits work?", { exact: true })).toHaveCount(0);
});

test("words typed while a new conversation's first answer comes are still in the box after it is drawn again under its id", async ({ page }) => {
  const me = member("draft");
  await join(page, me);
  await page.goto("/studio?new=1");
  await page.locator("#studio-box").fill("What does Pantara do?");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator("ol[aria-live=polite]").getByText("What does Pantara do?", { exact: true })).toBeVisible(); // sent: the box is cleared for the next words
  await page.locator("#studio-box").fill("And how do credits work?"); // typed while the answer comes
  await page.waitForURL(/\/studio\?c=/);
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#studio-box")).toHaveValue("And how do credits work?");
});
