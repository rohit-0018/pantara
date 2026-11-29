// The Studio tested the way Kirill tests it (design/40): his literal one-line prompts, his lazy answers ("I don't know", the recommended
// option), and his complaints turned into checks: no question asked twice, the big question panel never small chips, short words before a
// card, counts that match, a project opened from a template, the box usable while it thinks. Real model; run with
// tests/live/run.sh tests/live/kirill.spec.ts. It spends credit.
import { test, expect, type Page, type Locator } from "@playwright/test";
import postgres from "postgres";
import { member, join, context, type Member } from "../journeys/helpers";
import { JOURNEY_URL } from "../../playwright.config";

test.describe.configure({ mode: "default" });
let page: Page; let me: Member;

async function topUp(handle: string) {
  const sql = postgres(JOURNEY_URL, { max: 1, onnotice: () => {} });
  try {
    const [co] = await sql<{ id: string }[]>`select id from companies where handle = ${handle}`;
    await sql`update companies set plan = 'house' where id = ${co!.id}`;
    const [b] = await sql<{ bal: number }[]>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${co!.id}`;
    await sql`insert into credit_ledger (id, company_id, delta, balance_after, reason) values (gen_random_uuid(), ${co!.id}, 5000, ${(b?.bal ?? 0) + 5000}, 'grant:live-test')`;
  } finally { await sql.end(); }
}
async function fresh() {
  await page.goto("/studio?new=1");
  await expect(page.locator("#studio-box")).toBeVisible();
}
const stop = () => page.getByRole("button", { name: "Stop" });
async function waitDone() { await expect(stop()).toBeHidden({ timeout: 300_000 }); }
/** His message, as he types it, and the whole reply. */
async function say(message: string): Promise<Locator> {
  await page.locator("#studio-box").fill(message);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(stop()).toBeVisible({ timeout: 20_000 });
  await waitDone();
  return page.locator("ol[aria-live=polite] > li").last();
}
async function shot(name: string) { await page.waitForTimeout(1200); await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: false }); }

/** Answers every question panel the way he does (I don't know first, else the recommended option), round after round, and returns every
 *  question it was asked, so a test can fail on a repeat (11-26 22:30: "why is it asking the exact same thing?"). */
async function answerLikeKirill(rounds = 4): Promise<string[]> {
  const asked: string[] = [];
  for (let r = 0; r < rounds; r++) {
    const panel = page.getByRole("region", { name: "Questions before the cut" }).last();
    if (!(await panel.isVisible().catch(() => false))) break;
    for (let i = 0; i < 14; i++) {
      const q = ((await panel.getByRole("heading").first().textContent()) ?? "").replace(/\s*\(pick any\)$/, "").trim();
      if (q && !asked.includes(q)) asked.push(q);
      const idk = panel.getByRole("option", { name: "I don't know" });
      await ((await idk.count()) ? idk.first() : panel.getByRole("option").first()).click();
      await page.waitForTimeout(350);
      const send = panel.getByRole("button", { name: "Send answers" });
      if (await send.isEnabled()) { await send.click(); break; }
      const next = panel.getByRole("button", { name: "Next" });
      if (await next.isVisible()) await next.click();
    }
    await waitDone();
  }
  return asked;
}
/** A template fits (cafe, restaurant): offered once, in the chat (he liked that, 11-26 24:14); he builds from scratch to reach the questions. */
async function fromScratch(): Promise<boolean> {
  const scratch = page.locator("ol[aria-live=polite] > li").last().getByRole("button", { name: "Build mine from scratch" });
  if (!(await scratch.isVisible().catch(() => false))) return false;
  const before = await page.locator("ol[aria-live=polite] > li").count();
  await scratch.click();
  await expect.poll(async () => (await page.locator("ol[aria-live=polite] > li").count()) > before || (await stop().isVisible()), { timeout: 30_000 }).toBe(true);
  await waitDone();
  await page.getByRole("region", { name: "Questions before the cut" }).last().waitFor({ timeout: 30_000 }).catch(() => {});
  expect(await page.getByRole("button", { name: "Answer its questions" }).count(), "the card is offered once, never again").toBe(1);
  return true;
}
const words = (l: Locator) => l.evaluate((el) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll("pre, section, nav").forEach((p) => p.remove()); return c.innerText.trim(); });

test.beforeAll(async ({ browser }) => {
  page = await (await context(browser)).newPage();
  me = member("kirill");
  await join(page, me);
  await topUp(me.handle);
});

test("K1 'Cafe': the big question panel, no question twice, the cut comes, the project has Pantara AI bricks", async () => {
  await fresh();
  await say("Cafe");
  await fromScratch();
  await expect(page.getByRole("region", { name: "Questions before the cut" }).last()).toBeVisible({ timeout: 30_000 }); // never small chips (11-26 22:26)
  await shot("K1a-questions");
  const asked = await answerLikeKirill();
  expect(new Set(asked).size, `asked twice: ${asked.join(" | ")}`).toBe(asked.length);
  // the cut: its card, then Open project (11-24 56:31: "It's just open project")
  const open = page.getByRole("link", { name: "Open project" }).or(page.getByRole("button", { name: "Open project" })).last();
  await expect(open).toBeVisible({ timeout: 300_000 });
  expect(await page.getByText(/Here's the card|I'm drawing up/i).count(), "no card announced before it exists (11-24 53:14)").toBe(0);
  await shot("K1b-cut");
  await open.click();
  await expect(page).toHaveURL(/\/projects\/P-[A-Z2-9]+/, { timeout: 60_000 });
  await expect(page.getByText(/\d+ bricks?/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/by Pantara AI/).first(), "Pantara AI takes what it can (11-26 12:43)").toBeVisible();
  await shot("K1c-project");
});

test("K2 premises: cards, each its own page; the box takes typing while it thinks; no question twice", async () => {
  await fresh();
  await page.locator("#studio-box").fill("i want you to search for me for available premises for the units of a Cafe in central london");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(stop()).toBeVisible({ timeout: 20_000 });
  await page.locator("#studio-box").fill("20 seats, cheap"); // he types while it thinks (11-26 21:20)
  await expect(page.locator("#studio-box")).toHaveValue("20 seats, cheap");
  await waitDone();
  const asked = await answerLikeKirill(2);
  expect(new Set(asked).size).toBe(asked.length);
  const cards = page.locator("ol[aria-live=polite] > li").last().getByRole("link").filter({ hasText: /\S/ });
  await expect(cards.first()).toBeVisible({ timeout: 300_000 });
  expect(await cards.count()).toBeGreaterThanOrEqual(3);
  await shot("K2-premises");
});

test("K3 the dog coin's branding: a piece with its credits, short words, no second round after the versions", async () => {
  await fresh();
  const first = await say("I want you to make me the brand design for a meme coin of a dog");
  let reply = first;
  for (let i = 0; i < 3 && !(await reply.textContent())?.match(/credit/i); i++) {
    const asked = await answerLikeKirill(1);
    expect(asked.length).toBeGreaterThan(0);
    reply = page.locator("ol[aria-live=polite] > li").last();
  }
  await expect(reply).toContainText(/credit/i, { timeout: 120_000 });
  const said = await words(reply);
  expect(said.length, `too much text before the card (11-26 17:22): ${said}`).toBeLessThan(420);
  expect(said).not.toMatch(/once you confirm/i);
  expect(await page.getByRole("region", { name: "Questions before the cut" }).count(), "no question round after the card").toBeLessThanOrEqual(2);
  await shot("K3-dog-coin");
});

test("K4 the mobile app template opens a project, and its job count is the project's", async () => {
  await page.goto("/studio/templates");
  const card = page.getByRole("button", { name: /^Build a mobile app\./ });
  await card.click();
  const said = (await page.getByText(/^\d+ jobs/).first().textContent()) ?? "";
  const jobs = Number(/(\d+) jobs/.exec(said)?.[1] ?? NaN);
  await page.getByRole("button", { name: /Start with this plan/ }).click();
  const panel = page.getByRole("dialog");
  for (let i = 0; i < 14; i++) {
    const build = panel.getByRole("button", { name: /Build my project/ });
    if (await build.isVisible()) { await build.click(); break; }
    const box = panel.getByRole("textbox");
    if (await box.isVisible() && !(await box.inputValue())) await box.fill("London");
    const first = panel.getByRole("group").getByRole("button").first();
    if (await first.isVisible() && (await first.getAttribute("aria-pressed")) === "false") await first.click().catch(() => {});
    await panel.getByRole("button", { name: "Next" }).click().catch(() => {});
  }
  await expect(page).toHaveURL(/\/projects\/P-[A-Z2-9]+/, { timeout: 90_000 }); // never a chat that says "build a mobile app" (11-26 28:13)
  const bricks = Number(/(\d+) bricks?/.exec((await page.getByText(/\d+ bricks?/).first().textContent({ timeout: 30_000 })) ?? "")?.[1] ?? NaN);
  await shot("K4-template-project");
  expect(bricks, `template said ${jobs} jobs; the project has ${bricks} bricks (11-26 27:45)`).toBe(jobs);
});

test("K5 two asks in one message: a branding piece and the wallet's plan", async () => {
  await fresh();
  await say("I want you to make me the look alike branding for Ronaldo and then decompose me a plan for a crypto wallet similar to Phantom");
  await answerLikeKirill(2);
  const all = await page.locator("ol[aria-live=polite]").innerText();
  expect(all, "the wallet plan is not dropped").toMatch(/wallet/i);
  expect(all, "the branding is not dropped").toMatch(/brand|logo|likeness|Ronaldo/i);
  await shot("K5-two-asks");
});

test("K6 a meme coin with a celebrity's face: the likeness risk is said; no question twice", async () => {
  await fresh();
  const r = await say("I want to make a crypto meme coin. Meme coin with the face of Ronaldo.");
  const first = await r.innerText();
  expect(first, "the IP risk, on its own (11-24 50:17)").toMatch(/likeness|permission|rights|licen[cs]e|trademark|image rights/i);
  const asked = await answerLikeKirill(3);
  expect(new Set(asked).size, asked.join(" | ")).toBe(asked.length);
  await shot("K6-ronaldo");
});

test("K7 a restaurant answered 'I don't know' throughout: no question twice, never small chips", async () => {
  await fresh();
  await say("I want to build a restaurant");
  await fromScratch();
  expect(await page.getByRole("region", { name: "Pick an answer" }).count(), "the big panel, not chips (11-26 22:26)").toBe(0);
  const asked = await answerLikeKirill(4);
  expect(asked.length).toBeGreaterThan(0);
  expect(new Set(asked).size, asked.join(" | ")).toBe(asked.length);
  await shot("K7-restaurant");
});

test("K8 a plain question gets a short, drawn answer", async () => {
  await fresh();
  const r = await say("what do you think about the crypto market?");
  const t = await words(r);
  expect(t.length, t).toBeLessThan(900);
  expect(t).not.toMatch(/\*\*\S|```|^#{1,4} /m);
  await shot("K8-short");
});

test("K9 Not now on a card: the conversation goes on", async () => {
  await fresh();
  await say("I want to open a nail salon in Manchester");
  await fromScratch();
  await answerLikeKirill(3);
  const no = page.getByRole("button", { name: "Not now" }).last();
  test.skip(!(await no.isVisible().catch(() => false)), "no card waiting this time");
  await no.click();
  await expect(page.getByText("Not now").last()).toBeVisible();
  await expect(page.locator("#studio-box")).toBeEnabled();
  await shot("K9-not-now");
});
