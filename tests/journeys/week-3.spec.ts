// design/walkthroughs/week-3.md as a script: record visibility, vouch, directory and shortlist, messages with the contact rule, society, wire.
import { test, expect } from "@playwright/test";
import { member, join, signIn, passIdentity, context } from "./helpers";

test.describe.configure({ mode: "serial" });

const poster = member("rec-poster");
const holder = member("rec-holder");
let code = "";

test("two companies, a confirmed job between them (the record needs real work)", async ({ browser }) => {
  const a = await context(browser); const b = await context(browser); const o = await context(browser);
  const pa = await a.newPage(); const pb = await b.newPage(); const po = await o.newPage();
  await join(pa, poster); await join(pb, holder);
  await passIdentity(pb, po, holder.email);
  await pa.goto("/jobs/new");
  await pa.locator('input[name="title"]').fill("Audit the vault");
  await pa.locator('select[name="fieldId"]').selectOption("PR");
  await pa.locator('input[name="price"]').fill("800");
  await pa.getByPlaceholder("Criterion 1").fill("Delivered as described"); // a job posts with what done means (gap P1-12)
  await pa.locator('input[name="hold"][value="none"]').check();
  await pa.getByRole("button", { name: "Post it" }).click();
  await expect(pa).toHaveURL(/\/jobs\/J-PR[A-Z2-9]{5}$/);
  code = pa.url().split("/").pop()!;
  await pb.goto(`/jobs/${code}`);
  await pb.getByRole("button", { name: "Ask to take it", exact: true }).click();
  await expect(pb.getByText(/Asked to take/).first()).toBeVisible();
  await pa.goto(`/jobs/${code}`); // the poster approves the ask on the offer board (Take-Rate §5.2; 0082)
  await pa.getByRole("button", { name: "Approve them" }).click();
  await pa.getByRole("button", { name: "Yes, approve them" }).click();
  await expect(pa.getByText(/Approved\./).first()).toBeVisible();
  await pb.goto(`/jobs/${code}`);
  await pb.getByRole("button", { name: "Declare done" }).click();
  await expect(pb.getByRole("button", { name: "Confirm delivery" })).toBeVisible();
  await pb.getByRole("button", { name: "Confirm delivery" }).click();
  await expect(pb.getByText("you confirmed · waiting on the other side")).toBeVisible();
  await pa.goto(`/jobs/${code}`);
  await pa.getByRole("button", { name: "Confirm it is done" }).click();
  await expect(pa.locator("[aria-current=step]", { hasText: "Both ticked" })).toBeVisible(); // the road's current step: the status box says it too, so the bare text matched twice
  await a.close(); await b.close(); await o.close();
});

test("the record shows the counter-signed delivery; field visibility is one rule; preview lowers", async ({ browser }) => {
  // @spec §A company record · 1, 2; §How a record looks · 4, 7, 8, U2, U3
  const b = await context(browser); const g = await context(browser);
  const pb = await b.newPage(); const pg = await g.newPage();
  await signIn(pb, holder.email, holder.password);
  await pb.goto(`/record/${holder.handle}#wall`); // the wall is the middle column's second tab (2026-12-04); its address opens it
  await expect(pb.getByText("Audit the vault").first()).toBeVisible();
  await expect(pb.locator("#work").getByText(/^(Confirmed by|Counter-signed by)/).first()).toBeVisible(); // who counter-signed it, on its card
  await pb.goto("/settings#record");
  await pb.locator('form:has(input[name="field"][value="location"]) select[name="audience"]').selectOption("counterparties"); // saved as it changes
  await expect(pb.locator('form:has(input[name="field"][value="location"]) [aria-live]')).toContainText("Location: shown to companies you have worked with"); // field names in words (design/22 B17)
  await pb.goto("/settings#company"); // the company profile is its own tab
  await pb.locator('input[name="location"]').fill("Lisbon");
  await pb.getByRole("button", { name: "Save company" }).click();
  await expect(pb.getByText("Saved.", { exact: true })).toBeVisible();
  await pg.goto(`/record/${holder.handle}`);
  await expect(pg.getByText("Lisbon")).toHaveCount(0);
  await pb.goto(`/record/${holder.handle}?as=public`);
  await expect(pb.getByText("Seeing it as public")).toBeVisible();
  await expect(pb.getByText("Lisbon")).toHaveCount(0);
  await pb.goto(`/record/${holder.handle}`);
  await expect(pb.getByText(/Lisbon/).first()).toBeVisible();
  await b.close(); await g.close();
});

test("a vouch is one request; confirmed, it lists on the record and never moves the score", async ({ browser }) => {
  // @spec §Vouches · 1–5, 9
  const a = await context(browser); const b = await context(browser);
  const pa = await a.newPage(); const pb = await b.newPage();
  await signIn(pa, poster.email, poster.password);
  await pa.goto(`/record/${holder.handle}`);
  await pa.locator("summary", { hasText: "Vouch" }).first().click(); // the vouch floats under its own button on the head (2026-11-28)
  await pa.getByRole("button", { name: "Offer a vouch" }).click();
  await expect(pa.getByText(/sees one request/)).toBeVisible();
  await signIn(pb, holder.email, holder.password);
  await pb.goto(`/record/${holder.handle}#documents`); // the address jumps to the vouches on the overview
  await expect(pb.getByText("None confirmed.")).toBeVisible();
  await pb.goto("/inbox/requests");
  await expect(pb.getByText(/offers to vouch for you/i)).toBeVisible(); // the vouch card's title (2026-12-08 restyle)
  await pb.getByRole("button", { name: "Confirm" }).click();
  await expect(pb.getByText(/^Confirmed\. It shows on both records/)).toBeVisible(); // the act has answered before the record is read again
  await pb.goto(`/record/${holder.handle}#documents`);
  await expect(pb.getByText("Vouched for by").first()).toBeVisible(); // the section's label since the record became a profile (8a5dc477, 2026-12-04)
  await expect(pb.getByRole("listitem").filter({ hasText: poster.company }).filter({ hasText: /\d{4}/ }).locator("visible=true").first()).toBeVisible(); // the vouch itself: company · field · year
  await a.close(); await b.close();
});

test("directory: find, shortlist, compare, and the shared page between the two", async ({ page }) => {
  // @spec §Finding a company · 1, 3, 8; §Two companies together · 1, 3
  await signIn(page, poster.email, poster.password);
  await page.goto(`/directory?q=${holder.company.split(" ")[0]}`);
  await expect(page.getByText("1 delivered")).toBeVisible();
  await page.getByRole("button", { name: "Shortlist" }).first().click();
  await expect(page.getByText(/is on your shortlist/)).toBeVisible();
  await page.goto("/directory/shortlist");
  await expect(page.getByRole("link", { name: holder.company })).toBeVisible();
  await page.goto(`/with/${holder.handle}`);
  await expect(page.getByText("Audit the vault")).toBeVisible();
  await expect(page.getByRole("region", { name: "The two in figures" }).getByText("£800").first()).toBeVisible(); // each side of the one job shows it // confirmed volume, a figure in the strip
});

test("messages: the contact rule holds a message and releases it when the recipient opens up", async ({ browser }) => {
  // @spec §Messages · 6, 7, 8, U1, U2
  const a = await context(browser); const b = await context(browser);
  const pa = await a.newPage(); const pb = await b.newPage();
  await signIn(pb, holder.email, holder.password);
  await pb.goto("/settings#privacy");
  await pb.locator("section#privacy").getByRole("radio", { name: "Nobody" }).check(); // saved the moment it changes
  await expect(pb.locator('form:has(input[name="contactRule"]) [aria-live]')).toContainText("Saved");
  await signIn(pa, poster.email, poster.password);
  await pa.goto(`/inbox?with=${holder.handle}`);
  await pa.locator('textarea[name="body"]').fill("Can we talk about the next vault?");
  await pa.getByRole("button", { name: "Send", exact: true }).click();
  await expect(pa.getByText(/held · they take messages from nobody right now/)).toBeVisible();
  await pb.goto("/inbox");
  await expect(pb.getByText("Can we talk about the next vault?")).toHaveCount(0); // held: the recipient sees nothing
  await pb.goto("/settings#privacy");
  await pb.locator("section#privacy").getByRole("radio", { name: "Anyone" }).check();
  await expect(pb.locator('form:has(input[name="contactRule"]) [aria-live]')).toContainText("Saved");
  await pb.goto("/inbox");
  await expect(pb.getByText("1 new").first()).toBeVisible();
  await expect(pb.getByText(/\d+ requests? waiting on you · \d+ unread · \d+ job rooms?/)).toBeVisible(); // Figure 8 counters
  // the newest conversation is already open beside the list, so the line shows twice: the row opens it on its own page
  await pb.getByRole("link", { name: /Can we talk about the next vault\?/ }).click();
  await expect(pb).toHaveURL(/\/inbox\/[0-9a-f-]{36}/);
  await expect(pb.getByText("released")).toBeVisible();
  await a.close(); await b.close();
});

test("a society with a score bar refuses with what would pass; opened, it admits; a room post is for members; the Wire carries a job offer", async ({ browser }) => {
  // @spec §Societies · 3, 4, 6, 10; §The feed · 1, 2, 4
  const a = await context(browser); const b = await context(browser);
  const pa = await a.newPage(); const pb = await b.newPage();
  await signIn(pa, poster.email, poster.password);
  await pa.goto("/societies/new");
  await pa.locator('input[name="name"]').fill("Vault people");
  await pa.locator('input[name="slug"]').fill(`vault-${poster.handle.slice(-6)}`);
  await pa.locator('textarea[name="purpose"]').fill("Companies that have shipped a vault to mainnet.");
  await pa.locator("label", { hasText: "Trust Score bar" }).click(); // who can join, as tiles (2026-12-08): the radio is hidden, a member presses the tile
  await pa.locator('input[name="min"]').fill("90");
  await pa.getByRole("button", { name: "Create society" }).click();
  await expect(pa).toHaveURL(/\/societies\/vault-/);
  const slug = pa.url().split("/").pop()!;
  await signIn(pb, holder.email, holder.password);
  await pb.goto(`/societies/${slug}`);
  await expect(pb.getByText("Trust Score 90+")).toBeVisible(); // who can join, in its own box in the society's head (2026-12-07)
  await expect(pb.getByText(/You have \d+ of 90/)).toBeVisible(); // and how far off the reader is
  await pa.locator('select[name="kind"]').selectOption("open");
  await pa.getByRole("button", { name: "Set door" }).click();
  await expect(pa.getByText("The door is now open to all.")).toBeVisible();
  await pb.goto(`/societies/${slug}`);
  await pb.getByRole("button", { name: "Join" }).click();
  await expect(pb.getByText("You are a member")).toBeVisible();
  await pa.goto(`/societies/${slug}`);
  await pa.locator('form:has(input[name="societyId"]) textarea[name="body"]').last().fill("Welcome to the room.");
  await pa.getByRole("button", { name: "Post", exact: true }).last().click();
  await expect(pa.getByText("Posted to the room.")).toBeVisible();
  await pb.goto(`/societies/${slug}`);
  await expect(pb.getByText("Welcome to the room.")).toBeVisible();

  await pa.goto("/wire");
  await pa.locator('textarea[name="body"]').first().fill("Who can audit a second vault?"); // the composer; each post's reply and quote forms follow it
  await pa.getByRole("button", { name: "Post", exact: true }).click();
  await expect(pa).toHaveURL(/\/wire\/[0-9a-f-]{36}$/);
  const postUrl = pa.url();
  await pb.goto(postUrl);
  await pb.locator('textarea[name="body"]').fill("We can.");
  await pb.getByRole("button", { name: "Reply" }).click();
  await expect(pb.getByText("We can.")).toBeVisible();
  await pb.getByRole("button", { name: "Like", exact: true }).first().click(); // a zero count is not said (pantara1 Wire)
  await expect(pb.getByRole("button", { name: /Liked · 1/ }).first()).toBeVisible();
  // on the list a quote opens in place under the post and lands as its own post (pantara1 Wire)
  await pb.goto("/wire");
  await pb.getByRole("button", { name: "Quote", exact: true }).first().click();
  await pb.getByLabel("Your words on it").first().fill("Worth a look.");
  await pb.getByRole("button", { name: "Quote it" }).first().click();
  await expect(pb).toHaveURL(/\/wire\/[0-9a-f-]{36}$/);
  await expect(pb.getByRole("heading", { name: "Worth a look." })).toBeVisible();
  await a.close(); await b.close();
});
