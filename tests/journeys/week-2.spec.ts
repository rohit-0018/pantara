// design/walkthroughs/week-2.md as a script: post → match → agree → deliver → confirm → paid, and the Studio to a project.
import { test, expect } from "@playwright/test";
import { OPERATOR } from "./fixtures";
import { member, join, signIn, passIdentity } from "./helpers";

test.describe.configure({ mode: "serial" });

const poster = member("poster");
const holder = member("holder");
let code = "";

test("two companies join; both pass an identity check (the holder to take work, the poster to pay in: Take-Rate §8)", async ({ browser }) => {
  const a = await browser.newContext(); const b = await browser.newContext(); const o = await browser.newContext();
  const pa = await a.newPage(); const pb = await b.newPage(); const po = await o.newPage();
  await join(pa, poster);
  await join(pb, holder);
  await passIdentity(pb, po, holder.email);
  const o2 = await browser.newContext(); // a fresh operator page: signing in twice on one is not a journey anyone takes
  await passIdentity(pa, await o2.newPage(), poster.email);
  await a.close(); await b.close(); await o.close(); await o2.close();
});

test("post a job with criteria and held funds; it is on the market at once", async ({ page }) => {
  // @spec §Posting · 1, 2, 3; §The market · 8, U2
  await signIn(page, poster.email, poster.password);
  await page.goto("/jobs/new");
  await page.locator('input[name="title"]').fill("Half-written idea");
  await page.getByRole("button", { name: "Save as draft" }).click(); // a draft keeps what was typed (SPEC §A job · 6)
  await expect(page).toHaveURL(/\/jobs\/new\?draft=/);
  await expect(page.locator('input[name="title"]')).toHaveValue("Half-written idea");
  await page.goto("/jobs/new");
  await page.locator('input[name="title"]').fill("Index the bridge events");
  await page.locator('textarea[name="description"]').fill("A subgraph over the bridge contracts and a dashboard on top.");
  await page.locator('select[name="fieldId"]').selectOption("PR");
  await page.locator('input[name="price"]').fill("1,200.00");
  await page.getByPlaceholder("Criterion 1").fill("Subgraph deployed and synced");
  await page.getByPlaceholder("Criterion 2").fill("Dashboard shows the last 1,000 events");
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(page).toHaveURL(/\/jobs\/J-PR[A-Z2-9]{5}$/);
  code = page.url().split("/").pop()!;
  await expect(page.getByText("Subgraph deployed and synced", { exact: true })).toBeVisible(); // the criterion itself; its tick line also names it (design/54)
  await expect(page.getByText("£1,200").first()).toBeVisible(); // exact under £10,000, so the price shows in the hero, the price card and the terms
  const paid = page.getByRole("list", { name: "How it is paid" });
  await expect(paid.getByText("Visible to", { exact: true })).toBeVisible(); // the job's visibility scope (spec §Posting), a row of how it is paid
  await expect(paid.getByText(/^(Everyone|Members|The members of .+|One society|The poster and the companies it was offered to)$/)).toBeVisible();
  await expect(page.getByText(/Ref pi_/)).toHaveCount(0); // a Stripe PaymentIntent id is never shown as a reference to pay against
  // the job's own record of events (SPEC §Posting · 7, U5): posting is its first line (review of #36)
  const history = page.locator("section", { has: page.getByRole("heading", { name: "History", exact: true }) });
  await expect(history.getByText("Posted", { exact: true })).toBeVisible();
  await page.goto("/market");
  await expect(page.getByRole("link", { name: /Index the bridge events/ }).first()).toBeVisible(); // the feed's face link is named by its title, money and clock
});

test("the holder accepts from the market; it is on their work list at once; the poster funds; the operator confirms receipt", async ({ browser }) => {
  // @spec §A job · 4; §The work list · 2; SCOPE p4 Held funds
  const h = await browser.newContext(); const p = await browser.newContext(); const o = await browser.newContext();
  const ph = await h.newPage(); const pp = await p.newPage(); const po = await o.newPage();
  await signIn(ph, holder.email, holder.password);
  await ph.goto(`/jobs/${code}`);
  await ph.getByRole("button", { name: "Ask to take it", exact: true }).click();
  await expect(ph.getByText(/Asked to take/).first()).toBeVisible();
  await signIn(pp, poster.email, poster.password);
  await pp.goto(`/jobs/${code}`); // the poster approves the ask on the offer board (Take-Rate §5.2; 0082)
  await pp.getByRole("button", { name: "Approve them" }).click();
  await pp.getByRole("button", { name: "Yes, approve them" }).click();
  await expect(pp.getByText(/Approved\./).first()).toBeVisible();
  await ph.goto("/work");
  await expect(ph.locator("article").getByText(/^Waiting for .+ to fund £1,200$/)).toBeVisible(); // unfunded: the card waits on the poster, it does not push delivery; the holder waits on the price, the fee on top being the poster's (workRow holderFund, 2026-11-23)

  await pp.goto("/money");
  // the overview since 2026-12-07: a thing to pay is a card that says what it is as a chip, with the buttons that move it
  const owe = pp.locator("#fund");
  await expect(pp.getByRole("heading", { name: "You owe 1", exact: true })).toBeVisible();
  await expect(owe.getByText("Needs your payment", { exact: true })).toBeVisible();
  await pp.getByRole("button", { name: "Fund it" }).click();
  await expect(owe.getByText("How to pay")).toBeVisible(); // the card says what to do: how much, where to, and the reference
  await expect(owe.getByText(/^PT-/).first()).toBeVisible();
  // the details alone are not a payment: it is still the payer's step until they say it is sent
  await expect(owe.getByText("Needs your payment", { exact: true })).toBeVisible();
  await pp.getByRole("button", { name: "I've sent the transfer" }).click();
  await expect(owe.getByText("Sent, being confirmed", { exact: true })).toBeVisible();
  await expect(pp.getByRole("button", { name: "I've sent the transfer" })).toHaveCount(0);
  // said too early: taken back (asked first), it is the payer's step again; then said once more
  await pp.getByRole("button", { name: "Not sent yet", exact: true }).click();
  await pp.getByRole("button", { name: "Yes, not sent yet" }).click();
  await expect(owe.getByText("Needs your payment", { exact: true })).toBeVisible();
  await pp.getByRole("button", { name: "I've sent the transfer" }).click();
  await expect(owe.getByText("Sent, being confirmed", { exact: true })).toBeVisible();

  await signIn(po, OPERATOR.email, OPERATOR.password);
  await po.goto("/ops/money");
  const row = po.locator("article", { hasText: code }); // one queue item per hold
  await expect(row.getByText(/payer says sent/)).toBeVisible(); // the payer said it is sent: the operator looks for it first
  // the reference is typed from the statement, not filled in for the operator
  await expect(row.locator('input[name="reference"]')).toHaveValue("");
  await row.locator('input[name="reference"]').fill("BANK-STATEMENT-1");
  await expect(row.getByText(/That is not the reference this payer was given/)).toBeVisible(); // a reference that differs is said, not refused
  await row.getByRole("button", { name: /^Confirm .+ arrived$/ }).click();
  await expect(po.getByText(/Nothing waiting in: .*Transfers to look for/)).toBeVisible(); // the queue emptied
  await expect(po.locator("article", { hasText: code })).toHaveCount(0);
  await pp.goto("/money");
  await pp.getByRole("link", { name: /you paid in, held/ }).click(); // every figure on the money road opens the jobs behind it
  await expect(pp).toHaveURL(/list=paidInHeld#paid-in$/);
  await expect(pp.getByRole("heading", { name: "You paid in, held · 1", exact: true })).toBeVisible();
  // the four states: Held opens the jobs behind its figure, each a row with a chip saying where its money is (2026-12-08)
  await pp.goto("/money/held"); // the folded breakdown that linked here went with the overview's redesign (2026-12-07); the view stays at its address
  await expect(pp).toHaveURL(/\/money\/held$/);
  await expect(pp.getByRole("link", { name: /Index the bridge events/ })).toContainText("Work under way"); // money rows name the job by its title, never its code (2026-11-27)
  await h.close(); await p.close(); await o.close();
});

test("deliver, both confirm, the operator records the transfer: settled, invoiced, on both records", async ({ browser }) => {
  // @spec §A job · U3; design/08 lifecycle; review 13 A5
  const h = await browser.newContext(); const p = await browser.newContext(); const o = await browser.newContext();
  const ph = await h.newPage(); const pp = await p.newPage(); const po = await o.newPage();
  await signIn(ph, holder.email, holder.password);
  await ph.goto("/work");
  await ph.getByRole("button", { name: "Declare done" }).click(); // the card's move opens a panel that says what it does first
  const panel = ph.getByRole("region", { name: "Declare it done?" });
  await expect(panel.getByText("neither of you can confirm for the other")).toBeVisible();
  await panel.getByRole("button", { name: "Declare done" }).click();
  await expect(ph).toHaveURL(new RegExp(`/jobs/${code}$`)); // the act's href: the job page, where the confirmation lives
  await expect(ph.getByText("£1,344 held", { exact: true })).toBeVisible(); // what is held, in the Money tile: the price and the poster's 12% fee on top (fd7b2ebf), its reference under it
  await ph.getByRole("button", { name: "Confirm delivery" }).click();
  await expect(ph.getByText("you confirmed · waiting on the other side")).toBeVisible();

  await signIn(pp, poster.email, poster.password);
  await pp.goto(`/jobs/${code}`);
  await pp.getByRole("button", { name: "Confirm it is done" }).click();
  await expect(pp.locator("[aria-current=step]", { hasText: "Both ticked" })).toBeVisible(); // the road's current step: the status box says it too, so the bare text matched twice
  await expect(pp.getByText("Release pending").first()).toBeVisible();

  await signIn(po, OPERATOR.email, OPERATOR.password);
  await po.goto("/ops/money");
  const row = po.locator("article", { hasText: code });
  await row.locator('input[name="reference"]').fill("TRF-JOURNEY-1");
  await row.getByRole("button", { name: "Confirm the release" }).click();
  await expect(po.getByText(/Nothing waiting in: .*Releases to confirm/)).toBeVisible();
  await expect(po.getByText(`${code} release confirmed with reference TRF-JOURNEY-1; it is in the holder's balance.`)).toBeVisible(); // the row left; the sentence stayed

  await pp.goto(`/jobs/${code}`);
  await expect(pp.getByText("Settled", { exact: true }).first()).toBeVisible();
  await ph.goto("/money");
  await expect(ph.getByRole("link", { name: "£1,200 paid to you, from 1 job" })).toBeVisible(); // In and out, beside the payments: the whole price, the fee being the poster's on top (fd7b2ebf)
  await ph.goto("/money?list=paid#settled");
  await expect(ph.getByRole("heading", { name: "Paid · 1", exact: true })).toBeVisible();
  await expect(ph.getByText(/INV-\d{4}-\d{5}/).first()).toBeVisible();
  await expect(ph.getByRole("link", { name: "£1,200 paid to you, from 1 job" })).toBeVisible(); // the worker keeps the whole price (fd7b2ebf)
  await h.close(); await p.close(); await o.close();
});

test("the Studio is a conversation: typeahead, a cut drawn as a card, refused or confirmed onto the canvas, then the board posts a project", async ({ page }) => {
  // @spec §The Studio · 1, 2, 8, 11, U1, U5; design/29
  await signIn(page, poster.email, poster.password);
  await page.goto("/studio");
  await expect(page.getByRole("heading", { name: "What are we building?" })).toBeVisible();
  const box = page.getByRole("combobox", { name: "Message the Studio" });
  // the typeahead: a field or a trade by #, picked with the keys
  await box.fill("#Secur");
  await expect(page.getByRole("listbox", { name: "Suggestions" }).getByRole("option").first()).toBeVisible();
  await box.press("Escape");
  await expect(page.getByRole("listbox", { name: "Suggestions" })).toHaveCount(0);
  // leaving the box closes the list, so it never sits over the answer above it
  await box.fill("#Secu");
  await expect(page.getByRole("listbox", { name: "Suggestions" })).toBeVisible();
  await page.getByRole("heading", { name: "What are we building?" }).click();
  await expect(page.getByRole("listbox", { name: "Suggestions" })).toHaveCount(0);
  // work it cannot honestly cut: the card is drawn, nothing is spent until Confirm, and the refusal says why in plain words (26 C-5)
  await box.fill("open a vegan bakery in Lisbon");
  await box.press("Enter");
  const cut = page.getByRole("region", { name: "Proposed: Break this into jobs" });
  await expect(cut).not.toContainText(/credits?/); // the card names no credits (client call 2026-11-04)
  await cut.getByRole("button", { name: "Break it down" }).click();
  await expect(cut.getByText(/does not match any kind of work set up here/)).toBeVisible();
  // a new conversation: work it can cut lands on the canvas as bricks
  await page.getByRole("link", { name: "New conversation" }).click();
  await expect(page).toHaveURL(/\/studio\?new=1$/);
  await expect(page.getByRole("heading", { name: "What are we building?" })).toBeVisible(); // the new, empty conversation is drawn before typing
  await page.getByRole("combobox", { name: "Message the Studio" }).fill("Get my smart contracts audited and shipped to production");
  await page.getByRole("combobox", { name: "Message the Studio" }).press("Enter");
  const card = page.getByRole("region", { name: "Proposed: Break this into jobs" });
  await card.getByRole("button", { name: "Break it down" }).click();
  await expect(card.getByText("Done", { exact: true })).toBeVisible();
  const canvas = page.getByRole("complementary", { name: "The canvas" });
  await expect(canvas.getByRole("list", { name: "The jobs, in order" }).getByRole("listitem")).toHaveCount(5);
  await canvas.locator("#job-1 summary").click(); // each job closed until opened, then edited in place (client call 2026-11-07)
  await expect(canvas.getByText("What done means").first()).toBeVisible();
  await canvas.getByRole("textbox", { name: /^Job 1 price/ }).fill("1500");
  await canvas.locator("#job-1").getByRole("button", { name: "Set the price" }).click();
  await expect(canvas.locator("#job-1 summary")).toContainText("1,500");
  await expect(canvas.getByText("Why these jobs?")).toBeVisible();
  await canvas.getByRole("link", { name: "Edit on the board" }).click(); // "Open project" opens its project; the board is the other way on
  await expect(page).toHaveURL(/\/studio\/[0-9a-f-]{36}$/);
  await expect(page.getByText(/Trade "An existing codebase reviewed and put into production"/)).toBeVisible(); // the head's chip (2026-12-08)
  // the template asks before it fits (client call 2026-10-19, item 34): never audited, so there is no baseline to diff against
  const fit = page.getByRole("region", { name: "Fit this plan to you" });
  await fit.getByRole("group", { name: "Has this codebase been audited before?" }).getByLabel("No, never").check();
  await fit.getByRole("button", { name: "Fit the plan" }).click();
  await expect(page.getByText("Fitted to your answers: 4 jobs.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Row 4 price" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Row 5 price" })).toHaveCount(0);
  for (const seq of [1, 2, 3, 4]) await page.locator(`input[name="row.${seq}.price"]`).fill("900");
  await page.getByRole("button", { name: "Save the plan" }).click();
  // the plan's total in its head's figures: the four jobs with Pantara's fee on each, £108 on £900, and the split beside it (Checklist 28)
  await expect(page.getByText("£4,032", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("£3,600 work + £432 Pantara's fee").first()).toBeVisible();
  await page.getByRole("tab", { name: "Map" }).click();
  await expect(page.getByRole("heading", { name: /^Ways to cut it/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The map" })).toBeVisible(); // the drag-and-drop map replaced the static drawing
  await page.getByRole("tab", { name: "Post" }).click(); // the rail's "Open project" opens the project; posting rows is the Post tab
  await expect(page.getByText(/Free allows 3 open jobs at once/).first()).toBeVisible(); // a project's jobs are open jobs; Free allows 3 (Pantara-Plans.pdf p1)
  await page.locator('input[name="seqs"][value="4"]').uncheck();
  await page.getByLabel(/^I've checked these/).check(); // the owner's tick before work goes out (Checklist 54, design/53)
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/P-RJ[A-Z2-9]{5}$/);
  const project = page.url();
  // the project opens on its plans map (Checklist 36): one card per plan; the plan's own page holds its brick map, the dependency graph in
  // step columns, and List keeps the steps (design/51)
  const plans = page.locator("section#plans");
  await expect(plans).toBeVisible();
  await plans.locator('a[href*="/plans/"]').first().click(); // a plan's card; the project's own basics card links to #basics (design/51)
  await expect(page).toHaveURL(/\/projects\/P-RJ[A-Z2-9]{5}\/plans\//);
  const map = page.getByRole("group", { name: /^The project's map/ });
  await expect(map).toBeVisible();
  await expect(map.getByText("Step 2", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "List" }).click();
  // List is the plan's rows since 2026-12-09 (design/35): each with its state word; what a row waits on is read on the map above
  const rows = page.getByRole("list", { name: "Bricks" });
  await expect(rows).toBeVisible();
  await expect(rows.getByText("Not posted").first()).toBeVisible(); // seq 4 was left out of the post
  // what was sent off is kept as the company's own trade, offered to it next time (client call 2026-10-19, item 34)
  await page.goto("/studio?new=1");
  // its own trade, first among the starters after Carry on, said with its jobs (68d91e62); it turns last, about six seconds in (rotation.ts)
  await expect(page.getByRole("button", { name: /^Get my smart contracts audited and shipped to production again/ })).toBeVisible();
  // renamed, then deleted from its ⋯ menu; the project posted from it stays (design/29 §Sidebar, §Deleting a conversation)
  const convos = page.getByRole("navigation", { name: "Your conversations" });
  await convos.getByRole("button", { name: "More for Get my smart contracts audited and shipped to production" }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Rename" }).click();
  await convos.getByRole("textbox", { name: /^New name for / }).fill("Audit and ship");
  await convos.getByRole("textbox", { name: /^New name for / }).press("Enter");
  await expect(convos.getByRole("link", { name: "Audit and ship" })).toBeVisible();
  await convos.getByRole("button", { name: "More for Audit and ship" }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("group", { name: "Delete this conversation?" }).getByRole("button", { name: "Delete" }).click();
  await expect(convos.getByRole("link", { name: "Audit and ship" })).toHaveCount(0);
  await page.waitForLoadState("networkidle"); // the delete has reached the server before the reload reads it (a race seen 2026-11-29)
  await page.reload();
  await expect(convos.getByRole("link", { name: "Audit and ship" })).toHaveCount(0);
  await page.goto(project);
  await expect(page.locator("section#plans")).toBeVisible();
  // Edit details opens from the head wherever the page is (QA 2026-11-21): one drawer holding the brief and the order (Kirill 2026-11-22)
  await page.getByRole("button", { name: "Edit details", exact: true }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goto("/studio");
  await page.getByRole("link", { name: "New project" }).click(); // the sidebar's opens the make form, not just the list (QA 2026-11-21)
  await expect(page.getByRole("heading", { name: "Make a project" })).toBeInViewport();
});
