// design/walkthroughs/week-4.md as a script: assistant, plans and caps, prices, search, SEO, notification preferences, moderation and appeal.
import { test, expect } from "@playwright/test";
import { member, join, signIn, passIdentity, context } from "./helpers";
import { OPERATOR } from "./fixtures";

test.describe.configure({ mode: "serial" });

const poster = member("w4-poster");
const holder = member("w4-holder");
const CRON = "local-cron-secret"; // core/env.ts default; the journey server sets none

test("two companies and a confirmed job between them", async ({ browser }) => {
  const a = await context(browser); const b = await context(browser); const o = await context(browser);
  const pa = await a.newPage(); const pb = await b.newPage(); const po = await o.newPage();
  await join(pa, poster); await join(pb, holder);
  await passIdentity(pb, po, holder.email);
  await pa.goto("/jobs/new");
  await pa.locator('input[name="title"]').fill("Index the vault events");
  await pa.locator('select[name="fieldId"]').selectOption("PR");
  await pa.locator('input[name="price"]').fill("900");
  await pa.getByPlaceholder("Criterion 1").fill("Delivered as described"); // a job posts with what done means (gap P1-12)
  await pa.locator('input[name="hold"][value="none"]').check();
  await pa.getByRole("button", { name: "Post it" }).click();
  await expect(pa).toHaveURL(/\/jobs\/J-PR[A-Z2-9]{5}$/);
  const code = pa.url().split("/").pop()!;
  await pb.goto(`/jobs/${code}`);
  await pb.getByRole("button", { name: "Ask to take it", exact: true }).click();
  await expect(pb.getByText(/Asked to take/).first()).toBeVisible();
  await pa.goto(`/jobs/${code}`); // the poster approves the ask on the offer board (Take-Rate §5.2; 0082)
  await pa.getByRole("button", { name: "Approve them" }).click();
  await pa.getByRole("button", { name: "Yes, approve them" }).click();
  await expect(pa.getByText(/Approved\./).first()).toBeVisible();
  await pb.goto(`/jobs/${code}`);
  await pb.getByRole("button", { name: "Declare done" }).click();
  await pb.getByRole("button", { name: "Confirm delivery" }).click();
  await expect(pb.getByText("you confirmed · waiting on the other side")).toBeVisible();
  await pa.goto(`/jobs/${code}`);
  await pa.getByRole("button", { name: "Confirm it is done" }).click();
  await expect(pa.locator("[aria-current=step]", { hasText: "Both ticked" })).toBeVisible(); // the road's current step: the status box says it too, so the bare text matched twice
  await a.close(); await b.close(); await o.close();
});

test("assistant: an answer names its rows and its cost; a question outside the shapes is refused by name", async ({ browser }) => {
  // @spec §The assistant · 1, 2, 3, 5, U1, U2
  const b = await context(browser); const pb = await b.newPage();
  await signIn(pb, holder.email, holder.password);
  await pb.goto("/assistant");
  await pb.getByLabel("Your question").fill("what have I delivered");
  await pb.locator("main").getByRole("button", { name: /^Ask/ }).click(); // the page's own; the bar has "Ask Pantara AI" too (Checklist 33)
  await expect(pb).toHaveURL(/\/assistant\/[0-9a-f-]{36}$/);
  await expect(pb.getByText("Index the vault events").first()).toBeVisible();
  await expect(pb.getByText(/· \d+ credit/).first()).toBeVisible();
  await pb.getByLabel("Follow up").fill("tell me a joke about bridges");
  await pb.locator("main").getByRole("button", { name: /^Ask/ }).click(); // the page's own; the bar has "Ask Pantara AI" too (Checklist 33)
  await expect(pb.getByText(/I cannot answer that from the record/).first()).toBeVisible(); // in the status line and, kept, in the thread (25 T-18)
  // help on every screen: the door carries the page, the card says what it is for, the question is free
  await pb.goto("/money");
  // the bar's help holds the door that opens the panel on every page (2026-11-10); with no script it is still a link to the assistant about this page
  await expect(pb.getByRole("link", { name: "Ask about this page" })).toHaveCount(0); // the bar's pills are gone (owner 2026-11-28); the assistant still answers about a screen at /assistant?about=
  await pb.goto("/assistant?about=%2Fmoney");
  await expect(pb.getByText("About this screen", { exact: true })).toBeVisible(); // the card's label, not the box hint that says questions about this screen are free
  await expect(pb.getByRole("heading", { name: "Money" })).toBeVisible();
  await expect(pb.getByText("Fund a hold")).toBeVisible();
  await pb.getByLabel("Your question").fill("what can I do here?");
  await pb.locator("main").getByRole("button", { name: /^Ask/ }).click(); // the page's own; the bar has "Ask Pantara AI" too (Checklist 33)
  await expect(pb).toHaveURL(/\/assistant\/[0-9a-f-]{36}$/);
  await expect(pb.getByText(/^Money: What you owe/).first()).toBeVisible(); // the guide's line for Money (assistant/guide.ts)
  await expect(pb.getByText("screen · Money")).toBeVisible(); // source chips read in words (design/22 D)
  await expect(pb.getByText("about Money")).toBeVisible();
  // plain words: how to do a task, and a cut through the Studio's act from the assistant
  await pb.getByLabel("Follow up").fill("how do I post a job?");
  await pb.locator("main").getByRole("button", { name: /^Ask/ }).click(); // the page's own; the bar has "Ask Pantara AI" too (Checklist 33)
  await expect(pb.getByText(/Post it: on Post a job/).first()).toBeVisible(); // the guide names the button as the form labels it
  await pb.getByLabel("Follow up").fill("cut: a settlement layer taken to mainnet with an orderbook and a sequencer");
  await pb.locator("main").getByRole("button", { name: /^Ask/ }).click(); // the page's own; the bar has "Ask Pantara AI" too (Checklist 33)
  await expect(pb.getByText(/Cut into \d+ jobs/).first()).toBeVisible();
  await pb.getByRole("link", { name: "Studio plan · open the plan" }).click();
  await expect(pb).toHaveURL(/\/studio\/[0-9a-f-]{36}$/);
  await b.close();
});

test("plans: a cap refuses with the plan named; a plan change waits for the operator's record of payment, then lifts it", async ({ browser }) => {
  // @spec SCOPE §09 Premium; design/06 §premium
  const a = await context(browser); const o = await context(browser);
  const pa = await a.newPage(); const po = await o.newPage();
  await signIn(pa, poster.email, poster.password);
  for (const n of [1]) { // Free belongs to 1 society (Pantara-Plans.pdf p1)
    await pa.goto("/societies/new");
    await pa.getByLabel("Name").fill(`Room ${n} of ${poster.handle}`);
    await pa.getByLabel("Address").fill(`${poster.handle}-r${n}`);
    await pa.getByLabel("What it is for").fill("A room opened to test the cap.");
    await pa.getByRole("button", { name: "Create society" }).click();
    await expect(pa).toHaveURL(new RegExp(`/societies/${poster.handle}-r${n}$`));
  }
  // at the cap, the page says so before anything is filled in, with the plan that lifts it (25 T-6)
  await pa.goto("/societies/new");
  await expect(pa.getByText(/Free lets a company belong to 1 society.*move to Operator on Plans/)).toBeVisible();
  await expect(pa.getByRole("button", { name: "Create society" })).toHaveCount(0);
  await pa.goto("/premium");
  await expect(pa.getByText("Free", { exact: true }).first()).toBeVisible();
  await pa.getByRole("button", { name: "Choose Operator" }).click();
  await expect(pa.locator("span", { hasText: /^Pending payment$/ })).toBeVisible(); // the plan pill, not the panel's word list
  await signIn(po, OPERATOR.email, OPERATOR.password);
  await po.goto("/ops/money");
  const card = po.locator("article", { hasText: `${poster.company} → ` });
  await card.getByLabel("Reference").fill("BANK-REF-1");
  await card.getByRole("button", { name: "Payment received" }).click();
  await expect(po.getByText(/Nothing waiting in: .*Plan payments to confirm/)).toBeVisible();
  // the operator's record lands with its own request: the poster's next page reads it, so read until it does rather than race it
  await expect(async () => { await pa.goto("/societies/new"); await expect(pa.getByLabel("Name")).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 15_000 });
  await pa.getByLabel("Name").fill(`Room 3 of ${poster.handle}`);
  await pa.getByLabel("Address").fill(`${poster.handle}-r3`);
  await pa.getByLabel("What it is for").fill("The third room, under the bigger plan.");
  await pa.getByRole("button", { name: "Create society" }).click();
  await expect(pa).toHaveURL(new RegExp(`/societies/${poster.handle}-r3$`));
  await pa.goto("/premium");
  await expect(pa.getByText("Operator").first()).toBeVisible();
  // a job posted to the room from the room page is invisible to a member outside it (SPEC §Societies · 11, 12, U5)
  await pa.goto(`/societies/${poster.handle}-r3`);
  await pa.getByRole("link", { name: "Post a job to this society" }).click();
  await expect(pa.locator('input[name="visibility"][value="society"]')).toBeChecked();
  await pa.locator('input[name="title"]').fill("Room-only indexing job");
  await pa.locator('select[name="fieldId"]').selectOption("PR");
  await pa.locator('input[name="price"]').fill("300");
  await pa.getByPlaceholder("Criterion 1").fill("Delivered as described"); // a job posts with what done means (gap P1-12)
  await pa.locator('input[name="hold"][value="none"]').check();
  await pa.getByRole("button", { name: "Post it" }).click();
  await expect(pa).toHaveURL(/\/jobs\/J-PR[A-Z2-9]{5}$/);
  await pa.goto("/market");
  // Figure 9 lenses: the door's five readings, each a door; one opens as its own view, with the way back and the readings as a row
  for (const name of ["Matched to you", "Open now", "Re-cut", "Nobody has looked", "Closing soon"]) await expect(pa.getByRole("link", { name: new RegExp(`^${name}`) }).first()).toBeVisible();
  await pa.getByRole("link", { name: /^Closing soon/ }).first().click();
  await expect(pa).toHaveURL(/\/market\?soon=1$/);
  // the Market feed (2026-11-02) has no breadcrumb: the picked reading is marked current in the left column instead
  await expect(pa.getByRole("link", { name: /^Closing soon/ }).first()).toHaveAttribute("aria-current", "true");
  await pa.goto("/market");
  // the typical price: a card sets its price against its field's typical one ("£400 above typical") only where one exists, and says
  // nothing where it does not yet (2026-11-08, DEVIATIONS): no card says "no typical price yet" any more, whatever history the run built
  await expect(pa.getByText("no typical price yet")).toHaveCount(0);
  await pa.goto(`/societies/${poster.handle}-r3`);
  await expect(pa.getByText("Room-only indexing job").first()).toBeVisible(); // the poster, inside the room, finds it in the room
  await pa.goto("/market?q=Room-only");
  await expect(pa.getByText("Room-only indexing job")).toHaveCount(0); // and a room's job stays off the open market unless the room's filter is chosen (25 T-4)
  const b = await context(browser); const pb = await b.newPage();
  await signIn(pb, holder.email, holder.password);
  await pb.goto("/market?q=Room-only");
  await expect(pb.getByText("Nothing matches")).toBeVisible(); // the page answered, and answered with nothing
  await expect(pb.getByText("Room-only indexing job")).toHaveCount(0);
  await b.close();
  await a.close(); await o.close();
});

test("prices and search: a figure under the threshold says it is thin; the export answers; search finds the job", async ({ browser }) => {
  // @spec §Prices and market data · 1, 2, U1; §Search · 1, 2
  const a = await context(browser); const pa = await a.newPage();
  await signIn(pa, poster.email, poster.password);
  await pa.goto("/prices?field=PR");
  // every figure either names its sample or says it is thin; which one depends on how many PR jobs earlier journeys settled
  await expect(pa.getByText(/too few to say|read from \d+ settled jobs/i).first()).toBeVisible();
  const csv = await pa.request.get("/prices/export?field=PR");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toMatch(/text\/csv/);
  await pa.goto("/search?q=vault");
  await expect(pa.getByText("Index the vault events").first()).toBeVisible();
  await pa.goto("/search?q=zzqxv-nothing");
  await expect(pa.getByText(/Nothing|No results|nothing/).first()).toBeVisible();
  await a.close();
});

test("seo: a scan of a private address is refused by the guard and the failure is stored plainly, never a score", async ({ browser }) => {
  // @spec design/07 §risks (SSRF); §The platform underneath
  const b = await context(browser); const o = await context(browser);
  const pb = await b.newPage(); const po = await o.newPage();
  await signIn(pb, holder.email, holder.password);
  // SEO & GEO is House only (DEVIATIONS 2026-11-09; Plans doc, 0075): the holder moves to House the way a member does, and the operator records the payment
  await pb.goto("/premium");
  await pb.getByRole("button", { name: "Choose House" }).click();
  await expect(pb.locator("span", { hasText: /^Pending payment$/ })).toBeVisible();
  await signIn(po, OPERATOR.email, OPERATOR.password);
  await po.goto("/ops/money");
  const paid = po.locator("article", { hasText: `${holder.company} → ` });
  await paid.getByLabel("Reference").fill("BANK-REF-SEO");
  await paid.getByRole("button", { name: "Payment received" }).click();
  await o.close();
  // the scan screen is /seo/site under Business analytics (DEVIATIONS 2026-11-14); the check is guided since Kirill's review (2026-11-22):
  // the site, then markets and what matters (both optional), then the review's Run
  await expect(async () => { await pb.goto("/seo/site"); await expect(pb.getByLabel("Your site")).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 15_000 });
  await pb.getByLabel("Your site").fill("http://localhost:3100/welcome");
  for (let i = 0; i < 3; i++) await pb.getByRole("button", { name: "Next", exact: true }).click();
  await pb.getByRole("button", { name: /^Run check/ }).click();
  await expect(pb.getByText(/Scanning http:\/\/localhost:3100\/welcome/)).toBeVisible();
  const run = await pb.request.get("/api/internal/jobs/run", { headers: { authorization: `Bearer ${CRON}` } });
  expect(run.status()).toBe(200);
  await pb.goto("/seo/site");
  await expect(pb.getByText(/Pantara couldn.t read this site\. That address is not a public website, so it was not scanned\./)).toBeVisible(); // a sentence, never the raw error (26 Q-3); a site that cannot be read is "couldn't read", not a failure (Checklist 55.5, design/54)
  await expect(pb.getByText(/score \d+\/100/)).toHaveCount(0);
  await b.close();
});

test("notifications: a preference is one row per kind; security cannot be switched off", async ({ browser }) => {
  // @spec §Notifications · 4, 5, U3
  const a = await context(browser); const pa = await a.newPage();
  await signIn(pa, poster.email, poster.password);
  await pa.goto("/settings#notifications");
  const row = pa.locator('form:has(input[name="category"][value="jobs"])');
  await row.getByRole("radio", { name: "Hourly digest" }).check(); // saved the moment it changes
  await expect(row.locator("[aria-live]")).toContainText("Saved");
  await pa.reload();
  await expect(pa.locator('form:has(input[name="category"][value="jobs"])').getByRole("radio", { name: "Hourly digest" })).toBeChecked({ timeout: 20_000 });
  // security notices have nothing to change: no form, and the row says they always reach you
  await expect(pa.locator('form:has(input[name="category"][value="security"])')).toHaveCount(0);
  await expect(pa.locator("section#notifications").getByText("Always on: they keep your account safe.")).toBeVisible();
  await a.close();
});

test("moderation: a report is a queue row; upheld removes the post and tells both sides; an appeal can reverse it", async ({ browser }) => {
  // @spec §The feed · 5; §Societies · 10; §Administration · 3, 7
  const a = await context(browser); const b = await context(browser); const o = await context(browser);
  const pa = await a.newPage(); const pb = await b.newPage(); const po = await o.newPage();
  await signIn(pa, poster.email, poster.password);
  await pa.goto("/wire");
  await pa.getByLabel("Say something").fill("A post that will be reported in the journey.");
  await pa.getByRole("button", { name: "Post", exact: true }).click();
  await expect(pa).toHaveURL(/\/wire\/[0-9a-f-]{36}$/);
  const postUrl = pa.url();
  await signIn(pb, holder.email, holder.password);
  await pb.goto(postUrl);
  await pb.locator("summary", { hasText: "More" }).first().click(); // report sits behind the post's one quiet More
  await pb.getByRole("menuitem", { name: "Report" }).click(); // a row of the menu: its form opens in the menu's place (user 2026-11-27)
  await pb.locator('input[name="reason"]').fill("spam");
  await pb.getByRole("button", { name: "Report" }).click();
  await expect(pb.getByText(/reported|Thank you|told/i).first()).toBeVisible();
  await signIn(po, OPERATOR.email, OPERATOR.password);
  await po.goto("/ops/reports");
  const card = po.getByText("spam", { exact: true }).locator("xpath=ancestor::*[contains(@class,'py-3')][1]");
  await card.getByRole("button", { name: "Take it" }).click();
  await card.getByLabel("Decision").selectOption("upheld");
  await card.getByLabel("Reason").fill("Off-topic promotion.");
  await card.getByRole("button", { name: "Decide" }).click();
  await expect(po.getByText(/Decided: upheld/i)).toBeVisible();
  await pa.goto(postUrl);
  await expect(pa.getByText("This post was removed.")).toBeVisible();
  await pa.goto("/help");
  await expect(pa.getByText(/Decision against you · RP-[A-Z0-9]{6} · post/).first()).toBeVisible();
  await pa.getByLabel("What it is about").fill("The removed wire post");
  await pa.getByLabel("Your case").fill("It was an announcement of our own open job, not promotion.");
  await pa.getByRole("button", { name: "Appeal" }).click();
  await expect(pa.getByText(/Appeal · The removed wire post/)).toBeVisible();
  await po.goto("/ops/reports");
  const ap = po.getByText("The removed wire post").first().locator("xpath=ancestor::*[contains(@class,'py-3')][1]");
  await ap.getByLabel("Decision").selectOption("upheld");
  await ap.getByLabel("Reason").fill("Fair: it named their own job.");
  await ap.getByRole("button", { name: "Decide" }).click();
  await expect(ap.getByText(/decided · upheld/i)).toBeVisible();
  await pa.goto("/help");
  await expect(pa.getByText(/Appeal upheld: the decision is reversed/).first()).toBeVisible(); // Help says what the appeal did (design/22 B18)
  await a.close(); await b.close(); await o.close();
});
