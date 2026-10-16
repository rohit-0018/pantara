// What every screen is for, in the words of the person on it: the assistant's `screen_help` tool and the "Ask about this page" door
// read from here. A screen with no entry fails `assistant.test.ts` ("every screen has a guide"), so a new page brings its lines.
export type Guide = { path: string; name: string; what: string; can: string[]; states?: Record<string, string>; next?: string[] };

const G: Guide[] = [
  { path: "/", name: "Home", what: "Your day on Pantara: what waits on you, your work list and your record in one glance.", can: ["Open anything that waits on you", "Go to your work, inbox or record"], next: ["/work", "/inbox", "/money"] },
  { path: "/welcome", name: "Welcome", what: "What Pantara is: what is open and settled now, the twelve fields (each opens its part of the market), and how a job travels from posting to paid.", can: ["Join", "Sign in", "Open a field's market", "Read the market signed out"], next: ["/join", "/market"] },
  { path: "/market", name: "Market", what: "Every open job you may see, with its price, deadline and the poster's confirmed record.", can: ["Search by words", "Tap a lens, a state or how it pays (it applies at once)", "Price, deadline, society and order under More filters", "Accept a job from its card; save it or propose different terms under More", "Save this search, beside the count", "Post a job"], states: { Open: "anyone may apply", Taken: "somebody is doing it now", Disputed: "frozen until an operator decides", "Re-cut": "withdrawn and posted again", demo: "a sample row on this build, not a real job" }, next: ["/market/saved", "/jobs/new"] },
  { path: "/market/saved", name: "Saved", what: "Jobs you kept for later and searches that tell you when something new matches.", can: ["Open or remove a saved job", "Open a saved search on its results, or delete it", "Start a new search: see its matches on the Market, then name it"], next: ["/market"] },
  { path: "/work", name: "My Work", what: "Every job you hold (You are doing) or posted (You are waiting on), in bands by deadline: overdue, this week, later, then frozen, ticked not paid and the rest. The big number is what is overdue, or else what waits on your move.", can: ["Open a job", "Make the move that is yours on each card: mark delivered, confirm, fund, decide an offer", "Hand back, hand on or dispute under More", "Narrow by state, field, counterparty or dates under More filters", "Export CSV"], states: { Open: "nobody holds it yet", Accepted: "held; until the poster funds it, the card waits on them and delivering is at your own risk", Delivered: "waiting for both ticks; the card says whose is missing", "Both ticked": "money is on its way", Settled: "paid and invoiced", Disputed: "frozen for an operator", "Handed back": "the holder gave it up; refund pending", Withdrawn: "the poster took it down" }, next: ["/money", "/jobs/new"] },
  { path: "/jobs/new", name: "Post a job", what: "Four steps: what you need, what done means (the checks you both tick), price and deadline with what that work typically settled at, and who sees it and how it is paid. The card beside the steps is what the market will show.", can: ["Post it", "Save as draft", "Start from a draft or a template", "Use the typical price", "Choose who may see it and whether money is held"], next: ["/work", "/market"] },
  { path: "/jobs/:code", name: "Job", what: "One job: its brief, price, criteria, road from posted to settled, who holds it and what happens next.", can: ["Apply, counter-offer or invite", "Answer questions", "Accept or refuse an offer", "Mark delivered, confirm, hand back, withdraw or dispute", "Open the room with the other side", "Fund the hold", "Save for later, save as a template, re-post"], next: ["/work", "/money"] },
  { path: "/jobs/:code/edit", name: "Edit a job", what: "Change an open job that nobody holds yet.", can: ["Edit the brief, price, deadline and criteria"], next: ["/work"] },
  { path: "/inbox", name: "Inbox", what: "Your conversations on the left, newest first, unread in bold with how many are new; beside them, Waiting for an answer: every decision that waits on you.", can: ["Open a room and write", "Answer a request, invitation, offer or delivery from its card", "Switch lens: People, Job rooms, Societies; show archived rooms", "Search your messages"], states: { Held: "the other side takes messages from nobody right now" }, next: ["/inbox/requests"] },
  { path: "/inbox/:id", name: "Room", what: "One conversation as a chat: theirs on the left, yours on the right, the composer at the bottom. Messages held by the other side's contact rule say so.", can: ["Write and attach a file", "Mute, archive or report under More", "Cut a job from this (Post it)"], next: ["/inbox"] },
  { path: "/inbox/requests", name: "Requests", what: "What others ask of you: vouches offered, society invitations, offers on your posts, introductions.", can: ["Accept or decline each one", "Open and apply to a society that invited you"], next: ["/inbox"] },
  { path: "/wire", name: "Wire", what: "Short posts from companies, each next to its confirmed record; follow topics and fields.", can: ["Post (add a field, topic or one of your open jobs)", "Reply or quote", "Read one field (By field) and follow it, or a topic", "Make an offer on a post"], next: ["/inbox", "/market"] },
  { path: "/wire/:id", name: "Post", what: "One Wire post, its words as the heading, with its replies.", can: ["Reply", "Offer to fill a job it carries", "Quote, edit, delete or report under More"], next: ["/wire"] },
  { path: "/directory", name: "Companies", what: "Every listed company, ranked by work other companies confirmed (never by money), with its score, the fields it has delivered in and what it wants; at the foot, how companies and jobs meet.", can: ["Filter by field with a chip; available now; delivered in 90 days; order by delivered, score, recent or name", "More filters: location, size, score", "Shortlist a company", "More: invite to one of your open jobs, your shared page, write to them", "Show demo companies"], next: ["/directory/shortlist"] },
  { path: "/directory/shortlist", name: "Shortlist", what: "Companies you set aside, side by side: score and its four parts, delivered, volume, fields.", can: ["Invite one to an open job you posted", "Open a record", "Remove from the shortlist"], next: ["/directory"] },
  { path: "/record", name: "Your record", what: "Sends you to your company's own record page, where you edit it.", can: ["Open your record"], next: ["/record/:handle", "/settings"] },
  { path: "/record/:handle", name: "Record", what: "A company's public record: the score as a dial, how it is made (said about themselves, counted to 50; work others confirmed; paying on time; each part with its points and what would raise it), what moved it lately, confirmed work, links, licences; location to members only. On your own record, Raise your score lists the next points with a button each.", can: ["Vouch for or report another company", "Open the pair page", "On your own: headline and summary, links and their order, logo, a document, a licence, a credential link, pin or hide sections"], next: ["/record/:handle/history", "/settings"] },
  { path: "/record/:handle/history", name: "Score history", what: "Every change to the score, newest first: by how much, which of the four parts moved, and the event that caused it; the four parts as they stand today.", can: ["Read what moved the score"], next: ["/record/:handle"] },
  { path: "/with/:handle", name: "Pair page", what: "You and one other company: jobs between you, who waits on whom, confirmed volume and concentration.", can: ["Post a job to them", "Message them", "Choose who may open this page", "Open a shared job"], next: ["/network"] },
  { path: "/money", name: "Money", what: "What you must fund, what is owed to you and what it waits on, what is held, and what was paid, on one road from paying in to your bank; each figure opens its jobs. Held money paid by card sits with the payment provider; paid by bank transfer or USDC, it sits with Pantara until it is released. Payouts, invoices and how money moves are tabs.", can: ["Fund a hold", "Open the job behind any figure", "Open an invoice and download its PDF", "Add a payout account", "Ask for a payout"], states: { "You owe": "accepted, not yet paid in", Held: "paid in and locked until both sides tick", "Owed to you": "held for your work", Paid: "released by both ticks; what is paid to you is after the fee", "Being confirmed": "released into the holder's Pantara balance; an operator confirms it, and a payout takes it to a bank", "In your bank": "paid out to an account you named; a payout you asked for shows as requested until it is sent", "Waiting on you": "the next move is yours" }, next: ["/work", "/premium"] },
  { path: "/money/invoices/:number", name: "Invoice", what: "One invoice: the work or the fee, who to whom, paid when.", can: ["Download the PDF"], next: ["/money"] },
  { path: "/network", name: "Network", what: "Lines to every company you accepted a job with, reach up to three hops, shortest paths, availability.", can: ["Filter by field with a chip; dates and job size under More filters", "Find the shortest path to a company", "Set your availability", "Ask for an introduction"], next: ["/directory", "/societies"] },
  { path: "/projects", name: "Projects", what: "Jobs grouped into a project with dependencies; a job waits until the ones before it confirm.", can: ["Open a project", "Make a project", "Join or decline a project invitation"], next: ["/projects/:code", "/studio"] },
  { path: "/projects/:code", name: "Project", what: "One project: its jobs in order, which are blocked, invitations out.", can: ["Open a job", "Add or remove a job", "Set which job waits on which, and the order", "Invite a company"], next: ["/projects"] },
  { path: "/studio", name: "Studio", what: "Say what you need in a sentence and it is cut into priced jobs in the order they happen. A trade that is written up is used as written (start from one with a press); otherwise the model cuts it in the same shape; prices from settled work; thin rows say so.", can: ["Cut an objective", "Start from a written-up trade", "Open a plan"], next: ["/studio/:id", "/projects"] },
  { path: "/studio/:id", name: "Plan", what: "One plan, by phase (ground, build, verify, ship): each job with its price, set where it stands; Edit on a job opens its title, scope, checks, field, type, what it waits on and its phase. Post all or some: tick the rows and see their total.", can: ["Re-price, rename, re-phase or reorder rows", "Add a job or take one out", "Post some or all rows as a project", "Discard the plan"], next: ["/studio", "/projects"] },
  { path: "/assistant", name: "Assistant", what: "Answers from work completed here, with where each came from; a thin record is refused, never guessed. Questions about a screen are free.", can: ["Ask about your deliveries, money, score, prices, suppliers", "Draft a job", "Open an earlier conversation"], next: ["/studio"] },
  { path: "/assistant/:id", name: "Conversation", what: "One conversation with the assistant and the sources behind each answer.", can: ["Follow up", "Open a source"], next: ["/assistant"] },
  { path: "/prices", name: "Prices", what: "What fields settle at, from confirmed jobs only: the leading median first, every settled price plotted, then each field's median, spread and how fast jobs are taken; a field under three settled jobs is too few to say.", can: ["Pick a field and period with the chips", "Narrow by size or currency under More filters", "Save a view", "Set an alert", "Carry a price into a new job", "Export CSV"], next: ["/jobs/new"] },
  { path: "/race", name: "Race", what: "Four boards from confirmed work: height, breadth, flow, chain. Your place on the board you are reading leads, then its podium and the full board; opt in to appear.", can: ["Switch boards with the chips", "Join or leave the boards", "Open a company's record"], next: ["/record"] },
  { path: "/seo", name: "SEO", what: "Scans of your site: what search engines and AI assistants can read, the checks that need a fix (the ones that pass are folded away), and jobs proposed from them at a price you set; a failed scan refunds its credits.", can: ["Start a scan", "Post a proposed job"], next: ["/market"] },
  { path: "/premium", name: "Plans", what: "The plan you are on, how much of each cap you use and the credits left this month, then the three plans side by side with what each gives and costs; a change waits until the payment is confirmed.", can: ["Choose a plan", "Withdraw a pending change or cancel", "See credits left"], states: { "Pending payment": "starts when the payment is confirmed", Active: "caps and fee apply" }, next: ["/money"] },
  { path: "/societies", name: "Societies", what: "Rooms of companies in the same line of work: members post jobs only members see and talk inside. Each room has a door (open, score bar, a field, invitation or vote) and each card says whether you clear it.", can: ["Join or apply from the card where you clear the door", "Open a room you are in", "Start a society"], next: ["/societies/:slug", "/societies/new"] },
  { path: "/societies/new", name: "New society", what: "Start a society and choose its door.", can: ["Name it", "Set the door: vote, score or invitation"], next: ["/societies"] },
  { path: "/societies/:slug", name: "Society", what: "One society: its door, members, applicants and posts.", can: ["Apply", "Vote for or against an applicant", "Admit or refuse (runners)", "Invite", "Post inside", "Set the door or hand running over", "Leave"], next: ["/societies"] },
  { path: "/search", name: "Search", what: "Companies, jobs, societies and Wire posts you may see, grouped.", can: ["Search by word", "Open a result"], next: ["/market", "/directory"] },
  { path: "/notifications", name: "Notifications", what: "Everything that needs you, newest first and grouped by day; unread ones carry a brand rule. Each one opens the thing it is about.", can: ["Open the thing it is about", "Show one category (Jobs, Money, Messages…)", "Mark all read"], next: ["/settings"] },
  { path: "/settings", name: "Settings", what: "You and your company, in tabs: Account (name, timezone, currency, email), Sign-in and devices (password, second factor, sessions), Verification, Company and people, Record, Notifications, Privacy and data.", can: ["Change timezone, date format, currency", "End sessions", "Change a role or invite a person", "Choose email, digest or off per category", "Build an export", "Start the identity check"], next: ["/record", "/promises"] },
  { path: "/help", name: "Help", what: "The common problems, each answered in a line (open one to read it), and Reach a person: a ticket with a reference straight back. Appeal a decision, read answers.", can: ["Open a ticket", "Appeal", "Read answers"], next: ["/promises"] },
  { path: "/promises", name: "Terms", what: "The terms, every version, and the one you accepted.", can: ["Read", "Accept the current version"], next: ["/help"] },
  { path: "/join", name: "Join", what: "A few answers, every one used: a company or just you, the name, a handle, email and password. The emailed code unlocks posting and messaging; taking work also needs an identity check, reviewed by a person.", can: ["Join as a company or as yourself, and sign in"], next: ["/verify"] },
  { path: "/enter", name: "Sign in", what: "Sign in with email and password; a second step if you turned it on.", can: ["Sign in", "Reset a forgotten password"], next: ["/forgot"] },
  { path: "/enter/second", name: "Second step", what: "The six digits your authenticator shows, for accounts with a second factor; or a recovery code.", can: ["Enter the code", "Use a recovery code"], next: ["/enter"] },
  { path: "/forgot", name: "Forgot password", what: "Ask for a six-digit reset code by email.", can: ["Send a code"], next: ["/reset"] },
  { path: "/reset", name: "Reset password", what: "Set a new password with the emailed code; every other device is signed out.", can: ["Set a new password"], next: ["/enter"] },
  { path: "/verify", name: "Confirm your email", what: "Type the six digits that were emailed into the big box; posting and messaging open once it matches. Taking work also needs an identity check (Settings, Verification).", can: ["Enter the code", "Ask for a new one", "Correct the address"], next: ["/"] },
  { path: "/invite/:token", name: "Invitation", what: "An invitation to join a company or the platform.", can: ["Accept"], next: ["/join"] },
  { path: "/c/:token", name: "Credential", what: "A credential link a company shared: its record, read-only.", can: ["Read"], next: ["/record/:handle"] },
  { path: "/ops", name: "Operator overview", what: "Counts of what waits on an operator: checks, tickets, reports, money, faults.", can: ["Open any queue"], next: ["/ops/money", "/ops/tickets"] },
  { path: "/ops/faults", name: "Faults", what: "Errors the platform recorded, with the member's reference.", can: ["Mark seen", "Clear"], next: ["/ops/platform"] },
  { path: "/ops/checks", name: "Checks", what: "Identity and entity checks members started.", can: ["Record passed or failed"], next: ["/ops/members"] },
  { path: "/ops/tickets", name: "Tickets", what: "Help tickets from members.", can: ["Answer", "Close"], next: ["/ops/reports"] },
  { path: "/ops/reports", name: "Reports", what: "Reports on companies and posts, and appeals against decisions.", can: ["Take a report", "Decide: uphold or dismiss", "Decide an appeal"], next: ["/ops/members"] },
  { path: "/ops/money", name: "Operator money", what: "Transfers to look for (the payer has the reference; confirm only what arrived), releases and refunds to send, disputes to decide, payouts, plan payments.", can: ["Record a reference for each", "Decide a dispute: release, refund or split"], next: ["/ops/platform"] },
  { path: "/ops/members", name: "Members", what: "Every company and its state.", can: ["Restrict or set active", "Open a company"], next: ["/ops/reports", "/ops/checks"] },
  { path: "/ops/members/:company", name: "Member", what: "One company as the operator sees it: people, state, history.", can: ["Change its state with a reason"], next: ["/ops/members"] },
  { path: "/ops/invites", name: "Invites", what: "Invitation links with caps.", can: ["Make a link", "Revoke one"], next: ["/ops/members"] },
  { path: "/ops/audit", name: "Audit", what: "Every operator act, who did it and when.", can: ["Read"], next: ["/ops"] },
  { path: "/ops/settings", name: "Host", what: "Plans, their prices and caps; fields; host keys present or missing.", can: ["Edit a plan", "Open or close a field"], next: ["/ops/platform"] },
  { path: "/ops/platform", name: "Platform", what: "The last 24 hours, the queue, schedules, backups and the restore drill.", can: ["Run a backup", "Read the queue"], next: ["/ops/faults"] },
];

export const GUIDE: readonly Guide[] = G;

/** The guide for a path like `/jobs/J-PR2K3M9` or `/search?q=x`; null when no screen answers to it. */
export function guideFor(path: string): Guide | null {
  const clean = path.split("?")[0]!.replace(/\/+$/, "") || "/";
  const segs = clean.split("/");
  // the most literal match wins: /inbox/requests is its own screen, not a room called "requests"
  const hits = G.filter((g) => { const p = g.path.split("/"); return p.length === segs.length && p.every((s, i) => s.startsWith(":") ? segs[i]!.length > 0 : s === segs[i]); });
  return hits.sort((a, z) => (a.path.match(/:/g)?.length ?? 0) - (z.path.match(/:/g)?.length ?? 0))[0] ?? null;
}

/** A screen named in words ("the money page", "my work") → its guide. */
export function guideByName(words: string): Guide | null {
  const w = words.trim().toLowerCase().replace(/^(the|my)\s+/, "");
  return G.find((g) => g.name.toLowerCase() === w) ?? G.find((g) => g.path === `/${w.replace(/\s+/g, "-")}`) ?? G.find((g) => g.name.toLowerCase().includes(w) && w.length >= 4) ?? null;
}

const STOP = new Set(["a", "an", "the", "my", "to", "i", "do", "can", "how", "on", "in", "of", "for", "and", "or", "it", "this", "that", "page", "screen", "with", "me", "is", "what"]);
const tokens = (s: string) => new Set((s.toLowerCase().match(/[a-z][a-z-]{1,}/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.replace(/(ed|ing|s|e)$/, "")));

/** A task in words ("post a job", "end a session") → the screen that offers it and the line that says so. */
export function guideByTask(words: string): { g: Guide; line: string } | null {
  const want = tokens(words);
  if (!want.size) return null;
  const verb = [...want][0]!; // "vouch for a company" is about vouching, not about companies
  let best: { g: Guide; line: string; n: number; hits: number } | null = null;
  for (const g of G) for (const line of [...g.can, g.what]) {
    // a screen named for the task outranks another screen's button to it
    const have = tokens(`${line} ${g.name}`); const name = tokens(g.name);
    const hits = [...want].filter((w) => have.has(w)).length;
    const n = hits + [...want].filter((w) => name.has(w)).length + (have.has(verb) ? 1 : 0);
    if (n > (best?.n ?? 0) || (best && n === best.n && g.can.includes(line) && !best.g.can.includes(best.line))) best = { g, line, n, hits };
  }
  // two different words must land when the task is long (the bonuses rank, they never make one shared word a match:
  // "tell me a joke" is not the Saved screen because its line says "tell you"); a short task ("vouch for a company") may land on one
  return best && best.hits >= (want.size >= 3 ? 2 : 1) ? { g: best.g, line: best.line } : null;
}

/** The guide as one answer, read aloud. */
export function sayGuide(g: Guide): string {
  const states = g.states ? ` States: ${Object.entries(g.states).map(([k, v]) => `${k} means ${v}`).join("; ")}.` : "";
  const next = g.next?.length ? ` From here: ${g.next.map((n) => guideFor(n.replace(/:[a-z]+/g, "x"))?.name ?? n).join(", ")}.` : "";
  return `${g.name}: ${g.what} You can: ${g.can.join("; ")}.${states}${next}`;
}
