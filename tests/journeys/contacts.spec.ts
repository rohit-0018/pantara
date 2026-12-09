// Contacts, the umbrella CRM (design/42; the client's chat 2026-12-03): an empty Today that says how to start, adding a contact with a mark, a
// note whose email and profile link join them by themselves, a draft put into the reply box, an import that joins rather than duplicates,
// search by handle, and a watch. Asserts on what the next render shows.
import { isHidden } from "../../src/ui/nav-places";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { member, join, context, settleForAxe } from "./helpers";

// Contacts is built but hidden (ui/nav-places HIDDEN_PLACES, Rohit 2026-12-09): its journey runs again once it is shown
test.skip(isHidden("/contacts"), "Contacts is hidden until switched on");
test("Contacts: empty Today, add, enrich from a note, draft into the reply, import, search, watch", async ({ browser }) => {
  const page = await (await context(browser)).newPage();
  const m = member("crm");
  await join(page, m);

  await page.goto("/contacts");
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Engage next" })).toBeVisible();
  await expect(page.getByText("Nobody is waiting on a reply.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Import from LinkedIn or your phone" })).toBeVisible();
  await settleForAxe(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // add, with a Priority mark
  await page.getByRole("link", { name: "Add a contact" }).click();
  const add = page.getByRole("dialog", { name: "Add a contact" });
  await add.getByLabel("Name").fill("Ada Lovelace");
  await add.getByLabel("Company").fill("Engine Works");
  await add.getByLabel("Telegram").fill("@adal");
  await add.getByText("Priority", { exact: true }).click();
  await add.getByRole("button", { name: "Add them" }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Ada Lovelace", level: 1 })).toBeVisible();
  await expect(page.getByText("@adal")).toBeVisible();
  await expect(page.getByRole("button", { name: "Unmark Priority" })).toBeVisible();

  // a note's handles join her
  await page.getByText("Log something").click();
  await page.getByLabel("What happened").fill("Call notes. Write to ada@engine.example, profile https://www.linkedin.com/in/adalovelace");
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByRole("link", { name: "ada@engine.example" })).toBeVisible();
  await expect(page.getByRole("link", { name: "adalovelace" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Timeline with Ada Lovelace" })).toContainText("Call notes.");

  // a draft goes into the reply box
  await page.getByText("Draft a message").first().click();
  await page.getByRole("button", { name: "Draft a message" }).click();
  await expect(page.getByLabel("The draft")).toHaveValue(/Ada/);
  await page.getByRole("button", { name: "Put it in the reply" }).click();
  await expect(page.locator("#crm-reply-body")).toHaveValue(/Ada/);

  // import: one new person, one already known by her email
  await page.goto("/contacts/all?import=1");
  const imp = page.getByRole("dialog", { name: "Import contacts" });
  await imp.getByLabel("Or paste").fill("First Name,Last Name,URL,Email Address,Company,Position\nGrace,Hopper,https://www.linkedin.com/in/gracehopper,grace@navy.example,Navy,Admiral\nAda,Lovelace,,ada@engine.example,Engine Works,Founder");
  await imp.getByRole("button", { name: "Import them" }).click();
  await expect(imp.getByText("Read 2 from the CSV: 1 added, 1 already there.")).toBeVisible();

  // search by a handle; filter by a mark
  await page.goto("/contacts/all?q=gracehopper");
  await expect(page.getByRole("link", { name: /Grace Hopper/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ada Lovelace/ })).toHaveCount(0);
  await page.goto("/contacts/all?mark=priority");
  await expect(page.getByRole("link", { name: /Ada Lovelace/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Grace Hopper/ })).toHaveCount(0);

  // watch for mutuals from her page
  await page.getByRole("link", { name: /Ada Lovelace/ }).click();
  await page.getByRole("button", { name: "Watch for 14 days" }).click();
  await expect(page.getByRole("button", { name: "Stop watching" })).toBeVisible();
  await page.goto("/contacts/watches");
  await expect(page.getByText(/14 days left|13 days left/)).toBeVisible();

  // channels say plainly what is connected
  await page.goto("/contacts/channels");
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ask for WhatsApp" }).click();
  await expect(page.getByText(/You asked for WhatsApp to be connected/)).toBeVisible();
});
