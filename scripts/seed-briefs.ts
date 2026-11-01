// The briefs the local seeds (seed:me, seed:features) post their jobs with: what the work is, in the poster's words, so a job's caption
// and page read like a real post. Keyed by the job's title; a title without one gets a plain line built from the title.
const BRIEFS: Record<string, string> = {
  "Alert rules for the sequencer": "Pager rules for our sequencer: block lag, stuck batches and RPC error rates, each with a threshold we agree and a runbook line. Grafana alerting, wired to our PagerDuty.",
  "Wallet dashboard, usage charts": "Charts for the wallet's admin dashboard: daily active wallets, sends by chain and failed transactions. Our API already returns the numbers; we need the front end.",
  "Docs site for the indexer SDK": "A docs site for our indexer SDK: getting started, every public method with an example, and a search box. Built from the TypeScript comments where it can be.",
  "RPC dashboard tiles": "Six tiles for our RPC status dashboard: requests per second, p95 latency, error rate, top methods, node health and uptime this month. React, against our metrics endpoint.",
  "Explorer front end: token and address pages": "Token and address pages for our block explorer: balances, transfers with paging, holders and contract source. Our indexer API is ready; the designs are in Figma.",
  "Audit of the bridge contracts": "A security review of our bridge contracts, about 1,400 lines of Solidity across four files. A written report with every finding ranked, then a re-check of our fixes.",
  "Onboarding flow for the wallet": "The first-run flow for our wallet app: create or import, back up the phrase, pick a network. Five screens in Figma with their empty and error states.",
  "Indexer for the NFT collection pages": "An indexer that feeds our NFT collection pages: mints, transfers, sales and floor price, kept within a minute of the chain. Postgres out, with the schema documented.",
  "Launch visuals for the explorer": "Launch visuals for the explorer: a hero image, four social cards and a short loop for the announcement post, in our brand colours.",
  "Status page for the sequencer": "A public status page for the sequencer: current block, time since the last batch, incidents in the last 90 days. Static, refreshed every minute.",
  "Bridge metrics, handed back": "Metrics for the bridge: volume by route, time to finality and failed transfers, exported for our Grafana. Handed back once; open again for someone new.",
  "Review the sign-in flow copy": "Read through every screen of our sign-in and recovery flow and rewrite the copy: plain words, one action per screen, errors that say what to do next. There are fourteen screens in all: sign in, sign up, confirm your email, the magic link, two-factor setup, the code prompt, lost device, recovery codes, reset password, the new password form, locked account, session expired, the welcome back screen and the goodbye screen after deleting an account. Today they mix three voices, call the same thing by four names and hide the next step behind jargon like \"authentication challenge failed\". We want one voice, one name for each thing and a clear button on every screen. Deliver a copy deck in a shared doc, screen by screen, with the current line beside the new one, plus a short glossary of the words we keep. One round of edits after our review is included.",
  "Accepted, unpaid: audit of the staking module": "A review of the staking module: deposits, slashing and withdrawals, about 900 lines. A report with each finding ranked and a re-check after fixes.",
  "Delivered, waiting for your tick: onboarding flow": "The onboarding screens for the dashboard: sign up, connect a wallet, first project. Delivered as a Figma file with a clickable prototype.",
  "Dev Co delivered, poster to tick: explorer API": "A read API for the explorer: blocks, transactions and addresses, paged, with an OpenAPI file. Delivered and waiting on the poster's tick.",
  "Disputed: launch visuals": "Launch visuals for the token sale: a hero image and six social cards. The poster and the taker disagree on whether the brief was met.",
  "Expired: migrate the docs to the new site": "Move our docs from the old wiki to the new site, keep every link working with redirects, and fix the broken code samples on the way.",
  "Handed back: entity memo for the foundation": "A memo on where to set up the foundation: three jurisdictions compared on cost, time to form and what the token can do there.",
  "Held by Dev Co, hand-on proposed: RPC dashboard": "An internal dashboard for our RPC fleet: node health, latency by region and an alert history. React, against our metrics endpoint.",
  "Landing page copy": "Copy for our new landing page: a headline, three short sections on what the product does, and a call to action. Plain words, no jargon.",
  "Members only: wallet connect review": "Review how our dapp connects wallets: session handling, chain switching and what happens when a user rejects a request. A short written report.",
  "Paid in USDC: indexer for the bridge events": "Index every deposit and withdrawal event from our bridge into a public dashboard, with totals by day and by route. Paid in USDC.",
  "Paid: indexer for the NFT collection pages": "An indexer for the NFT collection pages: mints, transfers and sales, kept within a minute of the chain. Settled and paid.",
  "Refund pending: handed back by Dev Co": "Bridge metrics for our Grafana: volume by route and failed transfers. Handed back by the taker; the refund is on its way.",
  "Sequencer status page": "A public status page for our sequencer: current block, last batch and incidents in the last 90 days. Static, refreshed every minute.",
  "Wallet connect flow, front end": "Build the connect-wallet flow in our React app: the picker, chain switching and clear errors when a user says no. Our designs are ready.",
};

export const briefFor = (title: string) => BRIEFS[title] ?? `${title}. The details are on the job page; ask the poster anything before you take it.`;
export const SEED_BRIEFS = BRIEFS;
