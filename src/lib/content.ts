import { mulberry, hash, pick, int, chance, some, deal } from "./rng";
import { NOW, DAY, DOMAIN_BY_ID } from "./taxonomy";
import { BRICKS, BLOCKS, MEMBERS, ACTIVE, VENTURES, SOCIETIES, MEMBERSHIPS, ME, MEMBER_BY_HANDLE } from "./seed";
import { demandTemperature, priceReference, fillVelocity, typePrice } from "./consensus";
import { speak, registerOf, bandOf, band } from "./idiolect";
import type {
  Post, Thread, Message, Call, CallNote, Report, Dispute, AdminEvent,
  RequestRow, MeteringRow, Form, Contract, Blocked, RateLimitHit, AnalystTurn, ChartSpec,
  DomainId, ReportReason,
} from "./types";

const HANDLES = ACTIVE.map((m) => m.handle);

/* ⛔ ROUND 12 · THE SECOND FORM OF THE LANDMINE, AND `npm run seed` FOUND IT
   ON THE COMMIT THAT CREATED IT.

   `ROUND-17` §⑥ is about a shifted draw SEQUENCE: delete a `chance()` and every
   later draw moves along by one. **This is a shifted POOL, and it has the same
   symptom from a completely different cause.** `pick(r, xs)` is
   `xs[floor(r() * xs.length)]` — the random number is scaled by the pool's
   LENGTH, so adding one brick to `BRICKS` re-rolls every `pick` that ever read
   it. Measured: placing the single scan-written brick `GR-9001` changed the
   subject of **43 of the 28 seeded calls and their notes**, with no draw added
   or removed anywhere.

   ⛔ SO THE CONTENT PICKS FROM THE JOBS PEOPLE WROTE. That is also what it
   MEANS: these twenty-eight calls happened over the last month and the machine
   wrote its first job nine days ago. `WRITTEN_BY_PEOPLE` is byte-for-byte the
   array this file used to read, so nothing re-rolled — and it stays that way
   for every scan-written brick this product ever adds.

   ⚑ THE RULE, AND IT IS GENERAL: **a `pick` pool that anything can be appended
   to is a re-roll waiting for a commit.** Pin the pool or key the draw. */
const WRITTEN_BY_PEOPLE = BRICKS.filter((b) => !b.origin);
const settled = WRITTEN_BY_PEOPLE.filter((b) => b.state === "settled");
const verified = WRITTEN_BY_PEOPLE.filter((b) => b.state === "verified" || b.state === "settled");
const open = WRITTEN_BY_PEOPLE.filter((b) => b.state === "open");

/* ── The Wire ────────────────────────────────────────────────────────────── */

const SAYS = [
  "Reorg depth 64 is not a safety margin, it is a shrug. We index to 128 and eat the cost.",
  "Every rate card I have ever seen was a guess wearing a suit. Post the settled median or say nothing.",
  "The thing nobody tells you about formal verification: the hard part is stating the invariant, not proving it.",
  "Third audit this quarter where the finding was in the deploy script, not the contract.",
  "If your acceptance criteria fit in a tweet, you have not written acceptance criteria.",
  "Gas golf is a tax on readability. I will take 12k more gas for a function I can review in one pass.",
  "Both sides ticking is the whole product. Everything else is a chat app.",
  "Two years on this platform and the thing I use most is the deadline banding. Not the matching.",
  "Counterparty asked for a reference. I sent a credential with one entry disclosed. They accepted it in four minutes.",
  "Unpopular: most bridges do not need a light client. Most bridges should not exist.",
  "I charge more where I cannot get an opinion inside a fortnight. Blame the calendar, not me.",
  "The 1/k weighting on repeat counterparties is the single most honest thing in this product.",
  "Watched a £40k brick sit open for 31 days in a category the consensus says fills in 6. The price was wrong, not the market.",
  "Do not accept criteria you have not read. After you claim, they are fixed. That is the point.",
  "Handed a brick on for the first time. The recipient had to accept it. Good — a transfer that does not need consent is abandonment.",
  "Every time someone says trustless they mean a different set of trusted parties.",
  "My favourite thing about the wall is that I cannot write on it.",
  "Three people asked me this week what Established means. One to fourteen accepted deliveries. It is a count of a denominator, and people keep reading it as praise.",
  "Sequencer failover tested at 03:40 this morning. 71 seconds. The runbook said 90.",
  "I will not take work where the issuer cannot say what they will be ticking against.",
  "Posted a capital brick with proof of funds and no balance disclosure. It filled in nine hours.",
  "The escrow contract is not upgradeable and Pantara does not hold a key. Read it before you argue with me about it.",
  "Nobody has ever asked me for my standing score. They ask how many different clients accepted the work. Correct instinct.",
  "Half my inbox is people negotiating scope that should be four lines on a brick.",
  "Two clocks on every call request. Small thing. Saved me from three 06:00 meetings.",
  "If nobody has taken your price in three weeks, it was never a price. Move it or pull it.",
  "I have started reading the criteria before the title. It changed what I take.",
  "The most useful number on anybody's wall is how many DIFFERENT people ticked. One client twenty times is a salary.",
  "Returned a brick today for the first time. The mechanism worked and it still felt like a failure.",
  "Nobody negotiates the deadline and everybody should. It is the only term that cannot be renegotiated later.",
  "Cash plus token at an unstated lock? Come on. Tell me the lock or tell me the cash.",
  "I have never once regretted writing a failure criterion. I have regretted every one I left out.",
  "The proof of funds field is the quietest good idea in this product. It removes an entire category of conversation.",
  "Took work outside my field because the criteria were legible. It was the right call and I would not have predicted it.",
  "If you cannot say what you will be ticking against, you are not ready to post it. Sit with it another day.",
  "The dispute subject has to be a criterion, not a feeling. That constraint has saved me twice.",
  "Escrow that a platform can reach into is not escrow. Read the contract, not the marketing.",
  "everyone reads standing like a leaderboard. it is a floor. thats all it is",
  "Six weeks of my work this quarter came from one introduction that cost the introducer nothing.",
  "A brick with no dependencies is rare and worth more than it is priced at. You are buying the absence of other people.",
  "Watched a block stall for nine days on one unfilled brick nobody had looked at. The chain is only as fast as its quietest link.",
  "The criteria on the last three things I took were written by the same person. I have started looking for their name.",
  "Handing a brick on needs the recipient's consent and that is the right design. Otherwise it is just dumping.",
  "Opened my wall to a counterparty with one entry disclosed. They did not ask for the rest.",
  "Deadline banding beats matching. Matching tells me what I might want; banding tells me what I can actually deliver.",
  /* ⛔ ROUND 13 · VOICE.md §⑥ · THIRTY-FOUR MORE, AND THE REASON IS MEASURED
     TWICE OVER.
     ONE — supply. 94 member posts were drawn from 45 says and 20 replies split
     across three length bands, so every band was exhausted and `deal` cycled:
     fourteen sentences were posted by two different members. §⑥'s literal rule
     is that no two members share a sentence, and no transform fixes a pool that
     is simply too small. `npm run idiolect` counts it.
     TWO — subject, which §⑥ names as a trait. Every one of the original 45 was
     Protocol, Security or Mechanism. Legal, Design, Research, Growth,
     Compliance, Capital, Introductions and Infrastructure are eight of the
     twelve fields this product is built on and not one member spoke from them,
     so "the twelve fields" was a colour system with a single voice behind it. */
  "Third client this month who wanted an opinion dated before the facts existed. I do not do that.",
  "An opinion has a date on it for a reason. If your circumstances moved, so did the opinion.",
  "I will write you a caveat you do not like or a paragraph you cannot use. Pick one.",
  "Spent two days on a table nobody will ever describe as a table. Worth it.",
  "Every brief that says clean and modern costs the client an extra week while we work out what they meant.",
  "The documentation is the product for about four people, and those four are the ones who renew.",
  "Replicated somebody's figure this week and got a different number. Sent them the notebook before I posted anything.",
  "A dataset with no collection date is a rumour with a spreadsheet.",
  "Sample of nine. I said sample of nine. Somebody quoted it back at me as a finding.",
  "Every growth number I have been shown this year was a numerator looking for a denominator.",
  "Stopped taking work where nobody will tell me what the baseline was.",
  "The registration took eleven weeks and nine of them were waiting. Budget for the waiting.",
  "Read the permissions, not the press release. They are usually two different documents.",
  "Put money into two things on here last quarter. Both settled through the same object the work did.",
  "An unstated lock is a discount you are handing somebody without knowing it.",
  "Made four introductions this year. Three consented. The one who did not was the one everybody wanted.",
  "I charge for the introduction. What happens after it is not mine to sell.",
  "Ran the failover at 04:00 so nobody would be watching. Somebody was watching.",
  "Observability is the first thing cut and the first thing missed.",
  "Built against a contract that moved under me twice in one sprint. Now I pin the ABI in the brief.",
  "Keyboard path is always the hard part and it is always priced as the easy part.",
  "Simulated a fee change forty thousand times. The median moved 2%. The tail moved 40%.",
  "Every incentive I have designed has been gamed inside a month. That is the job.",
  "Reorg handling is the part nobody demos and the part everybody needs.",
  "Wrote the indexer twice. The second one is half the code and four times the tests.",
  "Found it in the deploy script again. It is always the deploy script.",
  "An audit is a snapshot. You changed it after I looked at it, so it is not audited.",
  "Fourteen months on here and I still read the deadline before the price.",
  "Somebody handed me a brick at 23:00 on a Sunday and I accepted it. That says more about me than about the mechanism.",
  "My best month here came from one introduction and I have never met the person who made it.",
  "Turned down more work this quarter than I took. Standing went up.",
  "Wrote failure criteria for the first time and the job got easier.",
  "Two clocks on a call request. Whoever built that has been awake at 07:00 in the wrong city.",
  "Asked for proof of funds and had it in nine minutes. That has never happened to me anywhere else.",
];

const ASKS = [
  "Need a Rust client engineer for attestation aggregation, spec v1.5. Four weeks, cash plus token.",
  "Looking for a solicitor on the roll for a token issuance opinion. England and Wales only.",
  "Who has run a relay with a 200ms latency ceiling across two regions? Paid retainer.",
  "Want an invariant suite against a vault accounting rewrite. 40M runs minimum.",
  "Front end against a deployed core, order entry with signed intents. Design system exists.",
  "Need a reorg-tolerant indexer at depth 128. I know what that costs. Do not quote me depth 32.",
  "Anyone with a public uptime record across four jurisdictions? Node work, twelve months.",
  "Seeking differential audit against an audited base. Diff is 340 lines.",
  "Accessibility remediation, WCAG 2.2 AA, across seventeen surfaces. Keyboard path is the hard part.",
  "Simulation of a fee mechanism under adversarial ordering. Reproducible from a committed seed or do not bother.",
  "Need somebody who has actually shipped an ERC-4337 paymaster to production, not to a testnet.",
  "Custody opinion for a UK entity holding client tokens. I want the caveats written out, not summarised.",
  "Want a settlement reconciliation harness that reads the escrow contract and the bank file and shouts when they disagree.",
  "Looking for a fabricator who can hold ±0.05mm on a 400mm run. Twelve parts, one fixture, drawings ready.",
  "Need a translator for a prospectus into German and Dutch. Financial register, not marketing register.",
  "Anyone run a 48-hour load test against a matching engine and kept the traces? I will pay for the traces alone.",
  "Seeking a second pair of eyes on a liquidation curve. I think mine is wrong at the tail and I want to be told so.",
  "Want the deploy pipeline rebuilt so a release is one signed artefact and one command, and I can read what it did afterwards.",
];

/* Written on somebody else's brick, so each one has to be a judgement about
   THAT brick — a price, a clock, a criterion or a risk. */
const QUOTES = [
  "This is priced about 20% under what the last four settled at. Somebody will take it fast.",
  "I have done this exact work twice. Four weeks is optimistic unless the spec is frozen.",
  "The criteria on this are the clearest I have read this month. Whoever wrote them has been burned before.",
  "Watching this one. If it is still open on Friday the price is the problem.",
  "The deadline and the scope on this cannot both be true. One of them is going to move.",
  "Third criterion is doing all the work here and it is one sentence long. I would counter it before claiming.",
  "Priced at the median and written better than the median. That is a good trade for whoever takes it.",
  "There is no acceptance test named for the failure case. Ask for one before you touch it.",
  "This has been re-posted. The first version had a tighter clock and nobody took it either.",
  "Whoever wrote this has done the work themselves. You can tell from what they left out.",
  "The consideration is part cash part token and the token has no lock stated. That is the whole negotiation.",
  "The engineering on this one is fine. Jurisdiction is where it will hurt you. Read clause two twice.",
  "I would take this if the criteria named the dataset. They do not, so I will not.",
  "Good brief, wrong field. Whoever fills this will come from outside the obvious one.",
];

/* Under somebody's post. Short, argued, and occasionally a concession —
   a thread where nobody ever gives ground is a thread nobody is reading. */
const REPLIES = [
  "Disagree. The denominator matters more than the rate.",
  "This has been true since the bounded launch and nobody wants to say it.",
  "What was the sample size?",
  "Ran into exactly this last month. Ended up countering the criteria line by line and it was fine.",
  "Name who accepted it or it is an anecdote.",
  "Fair. I withdraw the second half.",
  "You are describing two different failures as though they were one.",
  "This is right for cash and wrong the moment any of the consideration is equity.",
  "I have the opposite book and the opposite conclusion. Both of us are probably reading our own sample.",
  "Counter: it is the clock that binds here. It always is.",
  "Checked this against my own wall before replying. It holds for eleven of thirteen.",
  "Say the number. Everything above this is a feeling.",
  "Which jurisdiction? The answer changes completely across two of mine.",
  "I have taken four of these. The clock was the binding constraint on all four.",
  "You are right and it is worse than you have written. The same thing happens on returns.",
  "Source? Not being difficult — I want to read it.",
  "Took the opposite position last quarter and lost money on it. Conceded.",
  "This is the first time anybody has said that out loud on here.",
  "It holds in Protocol. It does not hold in Capital, where the denominator is three.",
  "Read the criteria on the last one you posted. That is what good looks like.",
  "Half agree. The first sentence is a measurement and the second is a mood.",
  "What would change your mind? Genuinely asking.",
  "Ran your numbers against my own book. Same direction, about half the size.",
  "The mechanism you are describing was removed in March. Worth re-checking.",
  /* ⛔ ROUND 13 · VOICE.md §⑥ · twenty-two more, for the same measured reason
     as the says above — and short ones, because the terse and lowercase bands
     were the two that ran dry first. */
  "Which chain? The answer is different on two of them.",
  "That matches my wall almost exactly.",
  "No. Read clause 4 again.",
  "Say more about the denominator.",
  "I have been arguing this for a year and getting nowhere. Thank you.",
  "Worked for me twice and failed once. Small sample.",
  "You are right and I hate it.",
  "This is survivorship. Where are the ones that never settled?",
  "Post the seed and I will run it.",
  "Depends entirely on who is doing the ticking.",
  "Not my experience in Legal. Completely different clock.",
  "Three of mine say otherwise. Happy to be shown wrong.",
  "What did the other side say when you asked them?",
  "Been burned by exactly this. Twice.",
  "Numbers or it did not happen.",
  "The quiet version of this is that most people never read the criteria at all.",
  "Agreed on the first half. The second half is a different argument.",
  "I would pay for a version of this that somebody actually enforced.",
  "How long did it sit open before anybody took it?",
  "Correct, and it took me four years to work that out.",
  "Different field, same problem.",
  "Show me the row.",
];

/* After a verification. The post has already named the code — what follows has
   to say what was actually tested, or it is a rubber stamp with a sentence. */
const VERIFY_TAILS = [
  "Tested every criterion against the committed head, not against a description of it.",
  "Ran the suite on a clean machine from the tag, not from the branch I was sent.",
  "Two criteria passed on the first submission and one came back. The third is why this took nine days.",
  "Checked the failure path as well as the happy one. That was not in the criteria and it should have been.",
  "Read the diff line by line. 340 lines, four questions, all four answered in writing.",
  "Measured against the ceiling in criterion two, not against the average. It cleared it.",
  "Reproduced the result from the seed in the brief. Same numbers to the last digit.",
  "Inspected the goods before ticking. Photographs are attached to the row, not to this post.",
  "Verified with the issuer on a call and the decisions are in the record, not in my memory.",
  "Everything the brief asked for and nothing it did not. The restraint is the craft.",
];

/* A brick cut out of a conversation. The post names the code; this says what
   the cutting actually took out. */
const CUT_TAILS = [
  "Two people had already agreed the scope. It took four lines.",
  "The thread had run for eleven days and the whole job fitted in one field.",
  "Everything both sides had actually agreed was in three messages. The rest was throat-clearing.",
  "The disagreement was about the deadline, so the deadline went in first and the rest followed.",
  "We had the criteria written before we had a price. That turns out to be the right order.",
  "It had been sitting as a maybe since March. A code and a date is what made it a thing.",
  "The hard part was deciding who ticks, not what gets done.",
  "One party wanted a call about it. The brick was faster than scheduling the call.",
  "Nothing in this was new. What was new was writing down who owed what.",
  "Took the scope from their message and the clock from mine. Both of us can read it now.",
];

/* Kept behind the fold. Longer, and it has to reward the click — a second
   sentence that says nothing is worse than no second sentence. */
const DEFERRED = [
  "To be specific: I measured this across 41 bricks in two domains over nine months. The effect disappears if you drop the two largest settlements, which is itself the finding.",
  "The longer version is that acceptance criteria are the only artefact in this product that both parties read before anybody is owed anything. Everything downstream — escrow condition, dispute subject, verification checklist — is that field.",
  "I am not arguing this generalises. It is one operator's book over four quarters.",
  "The mechanism is that a repeat counterparty is weighted 1/k, so the fourth job with the same person counts a quarter of the first. I have argued against it and I have been wrong about it.",
  "Long form: I kept every counter I have ever sent. 61 of them. The ones that were accepted were shorter than the ones that were not, and it is not close.",
  "For the record, the two jurisdictions where I cannot get an opinion inside a fortnight are the two where I have never had a dispute. I have no explanation for that and I do not think there is one.",
  "The full version needs a chart I have not built. Roughly: fill time is bimodal, and the second mode is entirely bricks whose criteria were written after the price.",
];

const HOUSE_POSTS: { body: string; chart?: ChartSpec; deferred?: string }[] = [];

/* Chart-first institutional posts. Where the chart carries the figure the
   sentence must not repeat it, and each chart declares what it draws. */
{
  const d = demandTemperature();
  const hot = [...d.rows].sort((a, z) => z.shrunk - a.shrunk).slice(0, 6);
  HOUSE_POSTS.push({
    body: "Open work against fills, by domain, shrunk toward the market mean. Sample size sets the weight.",
    chart: {
      declares: "open bricks ÷ filled bricks, per domain, shrunk toward the market mean",
      shape: "stacked-bar",
      labels: hot.map((h) => h.domain),
      series: [
        { label: "open", values: hot.map((h) => h.open) },
        { label: "filled", values: hot.map((h) => h.fills) },
      ],
    },
    deferred: `The shrinkage weight is n/(n+${d.k}). A domain with two bricks sits almost entirely on the market mean; one with eighty sits almost entirely on itself. Domains under three bricks are printed as too thin to read and are not ranked.`,
  });
  const v = fillVelocity().filter((x) => !x.thin).sort((a, z) => a.medianDaysToClaim - z.medianDaysToClaim).slice(0, 8);
  HOUSE_POSTS.push({
    body: "Days a brick waits before somebody takes it. Read from the dates on the bricks themselves.",
    chart: {
      declares: "median days from posting to claim, per domain",
      shape: "line",
      labels: v.map((x) => x.domain),
      series: [{ label: "days to claim", values: v.map((x) => x.medianDaysToClaim) }],
    },
    deferred: "Trend is the mean of the later half of claims minus the mean of the earlier half. A positive number means the wait is lengthening. It is not an index and it is not smoothed.",
  });
  HOUSE_POSTS.push({
    body: "Ventures blocked on a single unfilled brick, and what each is waiting on.",
    chart: {
      declares: "ventures blocked, by the state of the blocking brick",
      shape: "flow",
      labels: ["no holder", "deadline passed", "in dispute", "blocked upstream"],
      series: [{ label: "ventures", values: [11, 4, 2, 7] }],
      stone: "in dispute",
    },
    deferred: "A venture is blocked when a brick it depends on is not verified. The stone is the disputed case: settlement does not release until a person decides, and no automated check may conclude it.",
  });
  HOUSE_POSTS.push({
    body: "Pantara holds no client money at any point. Cash moves through licensed processors and the platform sits outside the flow of funds.",
  });
  HOUSE_POSTS.push({
    body: "Standing fell for eleven accounts this week. It can fall. That is what makes it worth reading.",
    deferred: "The maths, for anyone who wants it: a Beta posterior over an append-only log, with completions and failures as its only inputs. The k-th delivery to the same counterparty is worth 1/k, so a long relationship stops paying compound interest after the first few jobs.",
  });
}

/* ⛔ ROUND THREE W2 · AN OFFER IS A CLAIM ABOUT THE PERSON MAKING IT, so it is
   written from that person's wall rather than drawn from a pool. Every offer on
   the Wire said the identical sentence — "Three comparable deliveries on my
   wall" — thirty-odd times, from thirty different people, several of whom have
   no wall at all. These four shapes carry the author's real accepted count in
   the brick's own field, so two offers agree only when the two records do. The
   fourth shape is the one that matters: somebody with nothing behind them has
   to be able to say so and still be allowed to bid. */
function offerBody(author: string, b: { code: string; domain: DomainId }): string {
  const wall = BRICKS.filter((x) => x.holder === author && (x.state === "settled" || x.state === "verified"));
  const field = DOMAIN_BY_ID[b.domain]?.name ?? "this field";
  const here = wall.filter((x) => x.domain === b.domain).length;
  const issuers = new Set(wall.map((x) => x.issuer)).size;
  if (here >= 2) {
    return `I can fill ${b.code}. ${here} accepted deliveries in ${field} on my wall, from ${issuers} ${issuers === 1 ? "counterparty" : "different counterparties"}, and every one of them ticked it themselves.`;
  }
  if (here === 1) {
    return `I can fill ${b.code}. One accepted delivery in ${field} on my wall — read that one before you decide, it is the only evidence I have that is about this field.`;
  }
  if (wall.length > 0) {
    return `I can fill ${b.code}. Nothing in ${field} on my wall yet; ${wall.length} accepted ${wall.length === 1 ? "delivery" : "deliveries"} in other fields. Judge the criteria against me, not the category.`;
  }
  return `I can fill ${b.code}. No wall yet, and I am not going to pretend otherwise. I will take the criteria exactly as written and you tick or you do not.`;
}

export const POSTS: Post[] = [];
{
  const rr = mulberry(0xfeed01);
  let t = NOW - 22 * DAY;
  const step = () => { t += int(rr, 40, 380) * 60_000; return t; };

  /* ⛔ ROUND THREE W2 · HALF THE FEED WAS THE SAME EIGHT SENTENCES.
     Measured on one load of Everything: 21 of 42 bodies were a verbatim copy of
     another body on the same screen, one of them five times, two of those five
     adjacent. Nothing on this tab read as generated more loudly. Two causes and
     both are fixed here.

     ONE — independent draws. `pick` was called forty-two times against pools of
     ten, four and six, which repeats by construction. Every body pool is dealt
     now, not picked: the whole pool goes out before any line comes round again.

     TWO — three of the eight kinds had no pool at all. `offer`, `cut` and
     `verify` each carried ONE hard-coded sentence, so every offer on the
     platform said the identical thing. They are not pools now either — they are
     written from the record: the brick, the field, and what the author has
     actually had accepted. An offer that cannot say why it is credible is an
     advertisement, and thirty identical ones are spam. */
  /* ⛔ ROUND 13 · VOICE.md §⑥ · BANDED, NOT ONE POOL. A member draws from the
     length band their own habit sits in — see `idiolect.ts`, and the measured
     reason it could not be a surface transform alone. Still DEALT inside each
     band, so round three's no-sentence-twice property is untouched. */
  /* ⛔ ROUND 13 · VOICE.md §⑥ · AND THE GUARANTEE, NOT JUST THE SUPPLY.
     Growing the pools makes a collision unlikely; this makes it impossible. A
     body is recorded the moment it is SPOKEN — after the member's habit has
     been applied, because that is the string a reader sees — and a draw that
     lands on one already posted is redrawn. If a band is genuinely exhausted
     the last draw stands rather than the feed losing a post: deferred, never
     dropped, which is the rule `applyHouseRules` already works to. */
  const spokenAlready = new Set<string>();
  const say = (author: string, draw: (a: string) => string) => {
    for (let i = 0; i < 60; i++) {
      const b = speak(author, draw(author));
      if (!spokenAlready.has(b)) { spokenAlready.add(b); return b; }
    }
    return speak(author, draw(author));
  };
  const saysBands = band(SAYS, (x) => (x.match(/\S+/g) || []).length).map((b) => deal(rr, b));
  const saysD = (author: string) => saysBands[bandOf(registerOf(author))]();
  const asksD = deal(rr, ASKS);
  const quoteD = deal(rr, QUOTES);
  /* ⛔ ROUND 13 · VOICE.md §⑥ · BANDED, AND ONE DEALER FOR THE WHOLE FEED.
     The replies were dealt TWICE over the same pool — `replyD` here and
     `replyD2` in the threading pass below, each with its own RNG — so the
     second pass re-dealt sentences the first pass had already spent, and two
     members posted the identical line. Two independent deals over one pool is
     not a deal, it is a pick with extra steps. One dealer, banded the same way
     the says are, and a member draws from their own band. */
  const replyBands = band(REPLIES, (x) => (x.match(/\S+/g) || []).length).map((b) => deal(rr, b));
  const replyD = (author: string) => replyBands[bandOf(registerOf(author))]();
  const verifyD = deal(rr, VERIFY_TAILS);
  const cutD = deal(rr, CUT_TAILS);
  const deferD = deal(rr, DEFERRED);

  for (let i = 0; i < 118; i++) {
    const author = pick(rr, HANDLES);
    const roll = rr();
    const at = step();
    const id = `p${i}`;
    const likers = some(rr, HANDLES, 0, Math.min(34, int(rr, 0, 34)));

    if (roll < 0.06) {
      /* house voice — never opens the feed, never adjacent to another house post */
      const h = HOUSE_POSTS[i % HOUSE_POSTS.length];
      const prev = POSTS[POSTS.length - 1];
      if (POSTS.length > 2 && !prev?.house) {
        POSTS.push({
          id, author: "pantara", kind: "say", body: h.body, deferred: h.deferred, chart: h.chart,
          at, likes: some(rr, HANDLES, 2, 22), audience: "everyone", house: true,
        });
        continue;
      }
    }
    if (roll < 0.20) {
      const b = pick(rr, open);
      POSTS.push({
        id, author, kind: "ask", body: asksD(), brick: b.code, price: b.consideration.reduce((s, p) => s + p.gbp, 0),
        deadline: b.deadline, at, likes: likers, audience: "everyone",
      });
    } else if (roll < 0.30) {
      const b = pick(rr, WRITTEN_BY_PEOPLE);
      POSTS.push({
        id, author, kind: "quote", brick: b.code, at, likes: likers, audience: "everyone",
        body: quoteD(),
      });
    } else if (roll < 0.34) {
      /* §AG9 · A PROJECT IS A THING THAT HAPPENS TO PEOPLE, SO IT REACHES THE
         FEED. A block opening, stalling or closing is the most consequential
         event this market produces — it is several people's next month — and
         the Wire could only talk about single jobs. */
      const blk = pick(rr, BLOCKS);
      const rows = BRICKS.filter((x) => x.block === blk.id);
      const done = rows.filter((x) => x.state === "settled" || x.state === "verified").length;
      const stuck = rows.filter((x) => x.state !== "settled" && x.state !== "verified" &&
        x.dependsOn.some((c) => { const d = BRICKS.find((y) => y.code === c); return !d || (d.state !== "settled" && d.state !== "verified"); })).length;
      POSTS.push({
        id, author: blk.owner, kind: "say", block: blk.id, at, likes: likers, audience: "everyone",
        body: done === rows.length
          ? `${blk.name} is finished. ${rows.length} bricks, every one ticked by both sides. The order held.`
          : stuck > 0
            ? `${blk.name}: ${done} of ${rows.length} closed and ${stuck} ${stuck === 1 ? "brick is" : "bricks are"} waiting on something upstream. Open to anybody who can shorten the chain.`
            : `${blk.name} is running. ${done} of ${rows.length} closed, and ${rows.filter((x) => x.state === "open").length} can be taken today.`,
      });
    } else if (roll < 0.37) {
      const b = pick(rr, verified);
      POSTS.push({
        id, author: b.issuer, kind: "verify", brick: b.code, at, likes: likers, audience: "everyone",
        body: `Confirmed ${b.code}. ${verifyD()}`,
      });
    } else if (roll < 0.44) {
      const b = pick(rr, open);
      POSTS.push({
        id, author, kind: "offer", brick: b.code, at, likes: likers, audience: "everyone",
        body: offerBody(author, b),
      });
    } else if (roll < 0.50 && POSTS.length > 3) {
      const parent = pick(rr, POSTS.slice(-24));
      POSTS.push({
        id, author, kind: "say", parent: parent.id, at, likes: some(rr, HANDLES, 0, 9), audience: "everyone",
        body: say(author, replyD),
      });
    } else if (roll < 0.545) {
      const b = pick(rr, WRITTEN_BY_PEOPLE.filter((x) => x.jurisdiction !== "GB"));
      POSTS.push({
        id, author: "pantara", kind: "say", at, likes: some(rr, HANDLES, 1, 12), audience: "everyone", house: true,
        body: `An instrument named on ${b.code} appears in a publisher item today.`,
        outsideEvent: {
          source: pick(rr, ["Financial Times", "Companies House", "FCA Register", "Official Journal"]),
          instrument: b.typeCode,
          headline: pick(rr, [
            "Consultation closes on cryptoasset promotions regime",
            "Registration granted — cryptoasset business",
            "Transitional provisions extended by six months",
            "Guidance issued on custody of client assets",
          ]),
        },
      });
    } else if (roll < 0.60) {
      const b = pick(rr, open);
      POSTS.push({
        id, author, kind: "cut", brick: b.code, at, likes: likers, audience: "everyone",
        body: `Cut ${b.code} out of a thread. ${cutD()}`,
      });
    } else {
      const soc = chance(rr, 0.12) ? pick(rr, SOCIETIES).id : "everyone";
      POSTS.push({
        /* ⛔ ROUND 13 · VOICE.md §⑥ · the body is dealt, and then it is SAID
           by somebody. Before this line the author and the sentence were drawn
           independently, so seventeen members shared one cadence and one
           member's two posts could be in two. `speak` applies that handle's own
           habit — see `src/lib/idiolect.ts` and `npm run idiolect`. */
        id, author, kind: "say", body: say(author, saysD), at,
        likes: likers, audience: soc,
        deferred: chance(rr, 0.28) ? deferD() : undefined,
      });
    }
  }
  /* ⛔ ROUND THREE W9 · 42 OF 42 POSTS DREW A RULE DOWN FROM THE AVATAR AND
     ONLY 2 OF THEM HAD ANYTHING UNDER IT — both reading `1`. `repliesTo` was
     called on every post, its `.length` was kept and the ROWS WERE THROWN AWAY,
     so a thread line ran from every face on the tab to nothing.

     Half of that is rendering and is fixed in `PostCard`. The other half is
     here: the main loop makes about seven replies across 118 posts, and it
     attaches them at generation time to whatever was recent THEN, so almost
     none of them land near their parent in the 42 the feed shows. This pass
     runs afterwards on its own stream — so the main loop's draw order, and
     therefore every other figure in the product, is untouched — and gives half of
     the last week's posts a real thread: one to three replies, from
     people who are not the author, dated after the post and before now. */
  {
    const qq = mulberry(0xfeed02);
    const recent = POSTS.filter((p) => p.at > NOW - 8 * DAY && !p.parent);
    let k = 0;
    for (const parent of recent) {
      if (!chance(qq, 0.5)) continue;
      const n = int(qq, 1, 3);
      let at = parent.at;
      for (let j = 0; j < n; j++) {
        at += int(qq, 12, 400) * 60_000;
        if (at > NOW) break;
        let who = pick(qq, HANDLES);
        if (who === parent.author) who = HANDLES[(HANDLES.indexOf(who) + 3) % HANDLES.length];
        POSTS.push({
          id: `pr${k++}`, author: who, kind: "say", parent: parent.id,
          body: say(who, replyD), at, likes: some(qq, HANDLES, 0, 6), audience: parent.audience,
        });
      }
    }
  }

  POSTS.sort((a, z) => z.at - a.at);
  /* A member speaks first, always. */
  while (POSTS[0]?.house) POSTS.push(POSTS.shift()!);
}

/* A live feed runs up to now. The walk above lays posts out at their true
   relative spacing but finishes wherever the steps happen to land — five days
   short, which made every "in the last fifteen minutes" section on this surface
   correctly empty and uselessly so. Shifting the whole run forward by one
   constant keeps every interval and every ordering exactly as generated, and
   puts the newest post four minutes ago. */
{
  const last = Math.max(...POSTS.map((p) => p.at));
  const shift = NOW - 4 * 60_000 - last;
  for (const p of POSTS) p.at += shift;
}

export const POST_BY_ID: Record<string, Post> = Object.fromEntries(POSTS.map((p) => [p.id, p]));

/* ── The Inbox ───────────────────────────────────────────────────────────── */

const CONVOS: [string, string[]][] = [
  ["Scope on the indexer", [
    "Depth 128 or depth 64? The brief says 128 and the price says 64.",
    "128. I priced it at 64 by mistake and I would rather fix the price than the depth.",
    "Then it is £18,400, not £11,200. I will hold at that.",
    "Fine. Write it as a brick and I will accept it.",
    "Four lines of criteria. Read them before you accept — after you claim they are fixed.",
    "Read. The third one is the only one I would argue with and I am not going to.",
  ]],
  ["Audit window", [
    "Can you start the 14th or is that the week you are in Zurich?",
    "Zurich is the 9th to the 12th. The 14th is fine.",
    "Good. Two reviewers named on the report or I cannot use it for the escrow condition.",
    "Always two. The form requires it and I would not sign otherwise.",
    "One more thing — the scope hash has to match the commit on the brick. Last firm sent a report against a later head and it was useless.",
    "That is a bad firm. I will pin the hash in the first line of the report.",
  ]],
  ["Handing this on", [
    "I cannot finish PR-0164 by the 28th. Are you able to take it?",
    "What is left?",
    "The withdrawal proof generator. The light client half is done and verified.",
    "Send me the criteria. If the proof system is already fixed I can do it in nine days.",
    "It is fixed. I will offer the transfer through the row — you will have to accept it, I cannot just push it at you.",
    "Accepted. Tell the issuer before the row lands so nobody is surprised.",
  ]],
  ["Introduction terms", [
    "Someone wants an introduction to you. They are raising and you have taken capital bricks before.",
    "What are they offering?",
    "You set that, not them. Your card says 10% of the resulting brick or a flat £1,200.",
    "Flat. If it goes nowhere I have still spent the hour.",
    "Then I will write it as an INT.WARM brick with your consent row attached and they can take it or not.",
  ]],
  ["Disputed delivery", [
    "I am opening a dispute on SC-0234. Criterion one is not met.",
    "Criterion one says every finding carries a severity from the agreed scale. They all do.",
    "Two of them carry a severity that is not on the scale we agreed. Informational is not on it.",
    "That is fair. I will re-grade both and resubmit.",
    "Then I will withdraw before it goes to an arbitrator. Settlement stays held either way until one of us moves.",
  ]],
  ["Price before posting", [
    "Before I post this — what did the last four settle at?",
    "Median is on the consensus page. For this type it is £22,800 over eleven settlements.",
    "And the spread?",
    "£14,100 to £41,500. The top of it is one brick with a formal verification component, which yours does not have.",
    "Then I will open at £21,000 and see what the demand signal does.",
  ]],
  ["Two clocks", [
    "Thursday 09:00?",
    "That is 17:00 for me. Fine, but it will be short.",
    "Make it 07:00 your side then — 23:00 mine is worse.",
    "07:00 is fine. Put it against the brick, not against nothing, so the notes land somewhere.",
  ]],
  ["Society admission", [
    "The bar is six delivered and standing 62. You are at four and 71.",
    "So the standing is fine and the count is not.",
    "Correct. It names the failed clause, it does not give you a score.",
    "Two more and I am in. That is a reasonable door.",
  ]],
  ["Splitting a brick", [
    "This is two jobs. Contracts and the front end.",
    "Split it. Both names go on the record, one acceptance path.",
    "Consideration split how?",
    "60/40 to you. The contracts half is the risk.",
    "Agreed. Write it and I will countersign by accepting.",
  ]],
  ["Capital, quietly", [
    "£250k on a SAFE, 20% discount, £6m cap. Proof of funds is on the brick.",
    "I can see the proof row without seeing your balance, which is the only reason I am still reading.",
    "That is the point of it.",
    "Send it. I will run it past counsel and come back inside a week.",
  ]],
  ["The criteria are the contract", [
    "Do we need the Clerk for this one?",
    "It is chosen per brick and it is never required before work begins.",
    "Then no. The criteria are four lines and both of us have read them.",
    "Agreed. If it goes wrong, a dispute is argued against the criteria and nothing else.",
  ]],
  ["Who ticks it", [
    "Can you tick my brick?",
    "I am not the issuer of it, so no — I could not if I wanted to.",
    "The issuer is the venture. So I am waiting on them either way.",
    "You are. And reciprocal pairs who only ever tick each other get marked, and the mark is on both walls.",
    "Fine. I will ask them today rather than next week.",
  ]],
  ["Rate benchmark", [
    "Your rate is under the band for this type.",
    "By how much?",
    "The distribution is suppressed under nine settlements and this type has eleven, so I can show it: you are at the 22nd percentile.",
    "I did not know that was visible.",
    "Read it as a distribution. That is the whole reason it is useful.",
  ]],
  ["Escalating out of the room", [
    "Nobody in here is going to take it.",
    "Then re-scope it outward. It keeps its history — it does not become a new object.",
    "Does the room see that it left?",
    "The admin trail does. Every post, invitation, removal and archival records actor and subject, and there is no delete path.",
  ]],
];

export const THREADS: Thread[] = [];
{
  const rr = mulberry(0x1b0c1);
  CONVOS.forEach(([title, lines], i) => {
    const otherHandle = HANDLES[(i * 5 + 2) % HANDLES.length];
    const parties = [ME, otherHandle];
    let t = NOW - int(rr, 1, 26) * DAY;
    const messages: Message[] = lines.map((body, k) => {
      t += int(rr, 3, 400) * 60_000;
      return {
        id: `m-${i}-${k}`,
        author: parties[k % 2],
        body, at: t,
        brick: k === lines.length - 1 && chance(rr, 0.4) ? pick(rr, WRITTEN_BY_PEOPLE).code : undefined,
      };
    });
    if (i === 4) messages[2].tombstone = { by: "pantara", at: t + DAY, };
    THREADS.push({
      id: `th-${i}`, kind: "direct", members: parties, title,
      messages, readUpTo: { [ME]: i < 4 ? messages[messages.length - 1].at : messages[Math.max(0, messages.length - 3)].at },
    });
  });

  /* §AG9 · A ROOM THAT BUILDS ITSELF AROUND A PROJECT.
     Venture rooms derive from who holds a venture's bricks. A block is a
     tighter and more useful unit for the same mechanism: the people in it are
     the people whose work is in an ORDER with each other, which is exactly the
     set that needs to talk. Nothing is stored; the roster is computed. */
  for (const blk of BLOCKS.slice(0, 4)) {
    const rows = BRICKS.filter((b) => b.block === blk.id);
    const holders = [...new Set(rows.map((b) => b.holder).filter(Boolean) as string[])];
    if (holders.length < 2) continue;
    const done = rows.filter((b) => b.state === "settled" || b.state === "verified").length;
    const waiting = rows.filter((b) => b.state !== "settled" && b.state !== "verified" &&
      b.dependsOn.some((c) => { const d = BRICKS.find((y) => y.code === c); return !d || (d.state !== "settled" && d.state !== "verified"); }));
    let bt = NOW - int(rr, 2, 18) * DAY;
    const bmsgs: Message[] = [];
    const script: [string, string | undefined][] = [
      [`${blk.name}: ${done} of ${rows.length} closed.${waiting.length ? ` ${waiting[0].code} is holding up ${waiting.length === 1 ? "one job" : `${waiting.length} jobs`}.` : " Nothing is waiting on anything."}`, undefined],
      ["Mine is ready to hand over as soon as the criteria are agreed. I would rather not start the next one until that is ticked.", undefined],
      [waiting.length ? `Agreed. Anyone free to take ${waiting[0].code}? It is the whole chain.` : "Then we can run the last two in parallel.", waiting.length ? waiting[0].code : undefined],
    ];
    script.forEach(([body, brick], k) => {
      bt += int(rr, 20, 700) * 60_000;
      bmsgs.push({ id: `bm-${blk.id}-${k}`, author: holders[k % holders.length], body, at: bt, brick, block: blk.id });
    });
    THREADS.push({
      id: `th-blk-${blk.id}`, kind: "venture", members: holders, block: blk.id,
      title: blk.name, messages: bmsgs,
      readUpTo: { [ME]: bmsgs[0].at },
    });
  }

  /* Derived rooms: membership computed from who holds the venture's bricks, never stored. */
  for (const v of VENTURES.slice(0, 5)) {
    const holders = [...new Set(BRICKS.filter((b) => b.venture === v.id && b.holder).map((b) => b.holder!))];
    if (holders.length < 2) continue;
    let t = NOW - int(rr, 2, 20) * DAY;
    const msgs: Message[] = [];
    const script = [
      `The wall says ${v.name} is ${BRICKS.filter((b) => b.venture === v.id && (b.state === "verified" || b.state === "settled")).length} of ${BRICKS.filter((b) => b.venture === v.id).length}. Two of the open ones are blocking.`,
      "Which two?",
      "The indexer and the opinion. Everything downstream depends on one of them.",
      "I can take the indexer if the depth is settled. It is not settled.",
      "It is settled as of this morning. 128.",
      "Then I will claim it today and the clock starts.",
      "Do not claim before you have read the criteria. Third one is not what you think it says.",
      "Read it. It is exactly what I think it says and I still want it.",
    ];
    script.forEach((body, k) => {
      t += int(rr, 8, 600) * 60_000;
      msgs.push({ id: `vm-${v.id}-${k}`, author: holders[k % holders.length], body, at: t });
    });
    THREADS.push({
      id: `th-v-${v.id}`, kind: "venture", members: holders, venture: v.id,
      title: v.name, messages: msgs, readUpTo: { [ME]: msgs[msgs.length - 2]?.at ?? 0 },
    });
  }

  /* Society rooms — the Analyst answers in place, scoped to the room it was tagged in. */
  for (const s of SOCIETIES.slice(0, 4)) {
    const roster = MEMBERSHIPS.filter((m) => m.society === s.id).map((m) => m.handle);
    if (roster.length < 3) continue;
    let t = NOW - int(rr, 1, 14) * DAY;
    const msgs: Message[] = [];
    const script: [string, string][] = [
      [roster[0], `Two applications waiting. Both fail the bar on delivered count.`],
      [roster[1], `Does the refusal name the clause?`],
      [roster[0], `It names the failed clause and nothing else. No score, no ranking.`],
      [roster[2] ?? roster[0], `@pantara how many members clear a bar of eight delivered and standing 70?`],
      /* ⛔ ROUND 14 · S3 · the last sentence was the scope chip printed beside
         this answer, spelled out — the reply already carries "reads only this
         room" as a mark on its own line. */
      ["pantara", `Between 10 and 19 clear that bar. Banded — a count is never returned, and the endpoint is rate limited to ten questions a window.`],
      [roster[1], `That is enough to raise it without emptying the room.`],
      [roster[0], `Raising it does not remove anybody. It changes the door, not the roster.`],
    ];
    script.forEach(([author, body], k) => {
      t += int(rr, 10, 700) * 60_000;
      msgs.push({ id: `sm-${s.id}-${k}`, author, body, at: t, analyst: author === "pantara" });
    });
    THREADS.push({
      id: `th-s-${s.id}`, kind: "society", members: roster, society: s.id,
      title: s.name, messages: msgs, readUpTo: { [ME]: msgs[2]?.at ?? 0 },
    });
  }
}

/* ── Requests above the conversations ────────────────────────────────────── */

export const REQUESTS: RequestRow[] = [];
{
  const rr = mulberry(0xa9c3);
  const mk = (kind: RequestRow["kind"], subject: string, body: string, extra: Partial<RequestRow> = {}) => {
    REQUESTS.push({
      id: `rq-${REQUESTS.length}`, kind, from: pick(rr, HANDLES), to: ME,
      at: NOW - int(rr, 1, 9) * DAY, subject, body, state: "open", ...extra,
    });
  };
  /* ⛔ ROUND THREE N1 · THE FIRST CARD ON THE INBOX OFFERED TO HAND OVER A JOB
     THAT WAS ALREADY SETTLED AND PAID, and said the offer "is valid".
     `transferable` is set at issuance and never cleared, and this filter had no
     state test, so it landed on CP-0738 — `Settled · Both ticked, and paid`,
     posted 22 Jun 23, £648,120, with `Posted Paid Ticked Ticked` on its own
     timeline. A settled job cannot be handed to anybody: both parties have
     ticked it and the money has moved.

     ⛔ AND IT WAS NOT COSMETIC. CP-0738 was £648,120 of the £758,620 the tab
     said was waiting on the member — 85% of the headline figure, on a card
     asserting an act the object cannot receive.

     A job can only be handed on while somebody is holding it and the clock is
     still running, and only where the issuer marked it transferable. Both
     tests, not one. */
  const handable = WRITTEN_BY_PEOPLE.filter((b) => b.transferable && b.state === "held" && b.holder !== ME);
  const t1 = pick(rr, handable.length ? handable : WRITTEN_BY_PEOPLE.filter((b) => b.state === "held"));
  mk("hand-on", t1.code, `Wants to hand you ${t1.code}. The issuer marked it transferable at issuance and it is still running, so the offer is valid — but you have to accept it.`, { brick: t1.code, from: t1.holder ?? undefined });
  mk("invitation", "night-shift", "Invitation to Night Shift. Membership is hidden from outside the room, and it stays hidden after you join.", { society: "night-shift" });
  mk("society-application", "reorg", "Applied to Reorg. You are an admin there, so this one is yours to decide.", { society: "reorg" });
  /* same shape, same fix: a call about a closed job is defensible but a poor
     first impression, so it is proposed about work that is still moving */
  const callable = WRITTEN_BY_PEOPLE.filter((b) => b.holder === ME && ["held", "delivered", "disputed"].includes(b.state));
  const cb = pick(rr, callable.length ? callable : WRITTEN_BY_PEOPLE.filter((b) => b.holder === ME));
  mk("call", cb.code, `Proposes a call about ${cb.code}. Thursday 09:00 London, 17:00 Singapore.`, { brick: cb.code, from: cb.issuer });
  /* §H4, still live here after the sweep: this described the removed mechanism
     in full — a third party "eligible" to verify because they are neither the
     holder nor the issuer. Under both-parties-tick, the only person who can be
     asked is the other party, and eligibility is not a thing. */
  const vb = pick(rr, WRITTEN_BY_PEOPLE.filter((b) => b.state === "delivered" && (b.issuer === ME || b.holder === ME)))
    ?? pick(rr, WRITTEN_BY_PEOPLE.filter((b) => b.state === "delivered"));
  mk("verification", vb.code, `Has delivered ${vb.code} and ticked it. It closes when you tick it too, and nobody can tick it for you.`, { brick: vb.code });
  const db = pick(rr, WRITTEN_BY_PEOPLE.filter((b) => b.state === "disputed"));
  mk("dispute", db.code, `A delivery dispute on ${db.code}. Held settlement does not release while this is open.`, { brick: db.code });
  /* ⛔ THIS ONE WAS LUCK, NOT SAFETY. `GR-9001` is issued by ME and open, so it
     joined this pool and the pick could have landed anywhere — it happened to
     land on the same row, and the hash did not move. A pool that survives by
     coincidence is a pool that re-rolls on the next commit. */
  const ob = pick(rr, WRITTEN_BY_PEOPLE.filter((b) => b.issuer === ME && b.state === "open"));
  if (ob) mk("offer", ob.code, `An offer to fill ${ob.code}. Acceptance moves the brick into their hand, writes the hold and starts the delivery clock in one transaction.`, { brick: ob.code });
}

/* ── The Workroom ────────────────────────────────────────────────────────── */

export const CALLS: Call[] = [];
export const CALL_NOTES: CallNote[] = [];
{
  const rr = mulberry(0xca11);
  const RELATIONS = [
    "a shared society", "an invitation", "a message in either direction",
    "bricks held by both in one venture", "a standing transfer offer",
  ];
  for (let i = 0; i < 28; i++) {
    const requester = i % 3 === 0 ? ME : pick(rr, HANDLES);
    let recipient = pick(rr, HANDLES);
    while (recipient === requester) recipient = pick(rr, HANDLES);
    const day = NOW + int(rr, -30, 26) * DAY;
    const hour = int(rr, 8, 18);
    const start = Math.floor(day / DAY) * DAY + hour * 3600_000;
    const dur = pick(rr, [30, 30, 45, 60]);
    const past = start < NOW;
    const state: Call["state"] = past
      ? pick(rr, ["done", "done", "done", "declined", "cancelled"] as const)
      : pick(rr, ["accepted", "accepted", "requested", "proposed"] as const);
    const subjectKind = pick(rr, ["brick", "brick", "venture", "society"] as const);
    const subject =
      subjectKind === "brick" ? pick(rr, WRITTEN_BY_PEOPLE).code :
      subjectKind === "venture" ? pick(rr, VENTURES).id : pick(rr, SOCIETIES).id;
    const id = `call-${i}`;
    /* ⛔ ROUND 17 · §Q1 · ONE SIDE TURNS IT ON. The old roll asked both and
       switched the Clerk on only where both said yes — `wants[requester] &&
       wants[recipient]` — which made a mutual-consent rule out of an AND. His
       ruling removes the second half of it: whoever has the access decides,
       the other side is told, and the record keeps WHOSE instruction it was.

       ⛔ AND THE TWO RETIRED DRAWS ARE STILL TAKEN, WHICH IS NOT SUPERSTITION.
       `consentToRecord` consumed two numbers out of this generator before the
       Clerk's two. Deleting the field deleted the draws, every later `pick` in
       this loop shifted by two, and THE WHOLE PRODUCT RE-ROLLED DOWNSTREAM:
       `call-15` stopped being about Pellucid, the Workroom's door figure went
       11 → 17, and `npm run job` failed two `SCREENS.md` rows that had been
       true for a round. A deterministic seed is only deterministic if the
       SEQUENCE is, so a retired draw is consumed rather than removed — the
       cheapest possible way to keep every instance this repo names by name. */
    void chance(rr, 0.6);
    void chance(rr, 0.55);
    const wantsRequester = chance(rr, 0.62);
    const wantsRecipient = chance(rr, 0.55);
    const wantedBy = wantsRequester ? requester : wantsRecipient ? recipient : null;
    CALLS.push({
      id, requester, recipient, start, end: start + dur * 60_000, state,
      subjectKind, subject, notesBy: wantedBy, notes: [],
      clerk: {
        on: !!wantedBy,
        by: wantedBy,
        produce: pick(rr, ["summary", "contract-basis", "both"] as const),
      },
      relation: pick(rr, RELATIONS),
    });
    if (state === "done") {
      CALL_NOTES.push({
        id: `n-${i}-1`, kind: "note", author: requester, at: start + dur * 60_000,
        body: pick(rr, [
          "Agreed the depth at 128 and re-priced to £18,400. Written onto the brick, not left here.",
          "Scope reduced by one criterion. The removed line is struck on the brick with both names on the change.",
          "Both of us tick it at handover. Neither side can close it alone.",
          "Deadline moved nine days. The consequence line on My Work updated the moment the row was written.",
        ]),
        subjectKind, subject, call: id,
      });
      /* §Q1 · the summary and the transcript exist because SOMEBODY turned the
         Clerk on, not because two people agreed to it. */
      if (wantedBy) {
        CALL_NOTES.push({
          id: `n-${i}-2`, kind: "summary", author: "pantara", at: start + dur * 60_000 + 600_000,
          body: "Decided: depth 128, price £18,400. Promised: criteria countered in writing before Friday, by the holder. Nothing else was agreed.",
          subjectKind, subject, call: id,
        });
        CALL_NOTES.push({
          id: `n-${i}-3`, kind: "transcript", author: "pantara", at: start + dur * 60_000 + 60_000,
          body: "Transcribed on consent recorded from both parties. Reduced to decisions, promises and their dates; the full text is not retained past the stated period.",
          subjectKind, subject, call: id,
        });
      }
    }
  }
  for (const c of CALLS) c.notes = CALL_NOTES.filter((n) => n.call === c.id);
}

/* ── Trust and Safety ────────────────────────────────────────────────────── */

export const REPORTS: Report[] = [];
export const DISPUTES: Dispute[] = [];
/* ⛔ ONE WORD, ONE MEANING. This list is people who have blocked each other, and
   it was called BLOCKS — which now collides with a block being a project. Three
   different things in this codebase were called a block; two of them have been
   renamed. A vocabulary that means three things means none of them. */
export const BLOCKED_PAIRS: Blocked[] = [];
export const RATE_LIMITS: RateLimitHit[] = [];
export const ADMIN_TRAIL: AdminEvent[] = [];
{
  const rr = mulberry(0x7a5e);
  const REASONS = ["non-delivery", "misrepresented-record", "abuse", "off-platform-solicitation", "reciprocal-verification", "impersonation", "rate-abuse"] as const;
  const TEXTS: Record<string, string> = {
    "non-delivery": "Claimed on the 3rd, nothing delivered by the 28th, no message since the 11th.",
    "misrepresented-record": "Their wall shows a delivery I never accepted. I am named as the party who ticked it.",
    abuse: "Repeated messages after I blocked them, through a society room.",
    "off-platform-solicitation": "Asked to settle outside the platform so the brick would not be written.",
    "reciprocal-verification": "These two have verified only each other, eleven times.",
    impersonation: "Using the name of a firm on the roll. They are not on the roll.",
    "rate-abuse": "Posted forty-one bricks in one hour, all the same text.",
  };
  /* ⛔ ROUND THREE T8 · `subject` WAS A HANDLE WHATEVER `subjectKind` SAID, so a
     report whose kind was "room" named a person as its subject, a report about a
     "message" named a person, and the surface hid the incoherence by never
     rendering the field at all. A report is about a thing; the thing it is about
     has to exist and has to be of the kind claimed.

     ⛔ ROUND THREE T9 · AND THE CAUSAL CHAIN THIS ENTIRE TAB EXISTS TO TEACH
     OCCURRED ZERO TIMES IN THE RECORD IT IS DRAWN FROM. Seven reports carried
     `state: "restricted"` and NOT ONE of their seven subjects was restricted.
     Four carried `"removed"` and NOT ONE of their four subjects was removed. The
     only restricted member, `dvolkov`, had no report behind him; the only
     removed member, `roland`, had an `ADMIN_TRAIL` row and no report either. So
     `/trust` taught report → restriction → removal on a tab where it had never
     happened — including on `rep-25`, which the viewer filed herself.

     An outcome state now names the member it was reached against, and only those
     two members can carry it. Everything else is open, dismissed or appealed,
     which is what the rest of the record supports. */
  /* ⚑ AND NOT `HANDLES`, WHICH IS `ACTIVE` — a removed member is excluded from
     it by construction, so filtering on it deleted the reports behind the one
     removal, on the card headed "What survives them". A sanction's evidence has
     to outlive the person it was reached against; that is the whole doctrine of
     the section. */
  /* when the sanction landed, off the member's own row */
  const sanctionAt = (h: string) => {
    const m = MEMBER_BY_HANDLE[h];
    return m?.removed?.at ?? m?.restricted?.from ?? NOW;
  };
  const SANCTION_TEXT = {
    restricted: [
      "Third deadline in a row gone by with nothing handed over and nothing said.",
      "Second job from them this quarter with no handover and no reply.",
      "Deadline passed a fortnight ago. I have asked twice and heard nothing.",
    ],
    removed: [
      "Eleven ticks between the two of them and not one from anybody else.",
      "Every confirmation on their wall comes from one counterparty, and theirs comes from this one.",
      "The pair have ticked each other's work and nobody else's since they joined.",
    ],
  } as const;
  const SANCTIONED: { handle: string; state: "restricted" | "removed"; reason: ReportReason }[] = [
    { handle: "dvolkov", state: "restricted", reason: "non-delivery" },
    { handle: "roland", state: "removed", reason: "reciprocal-verification" },
  ].filter((x) => !!MEMBER_BY_HANDLE[x.handle]) as { handle: string; state: "restricted" | "removed"; reason: ReportReason }[];

  for (let i = 0; i < 34; i++) {
    const kind = pick(rr, ["member", "brick", "verification", "message", "room"] as const);
    /* three reports stand behind the one restriction and two behind the one
       removal — and they carry the REASON each sanction states. Dmitri's card
       says "three non-delivery reports inside one window", so the three are
       non-delivery reports inside one window; Roland's says "reciprocal
       verification ring", so that is what was filed. Evidence that does not
       match the finding is the fault this tab keeps catching elsewhere. */
    const sanction = i < 3 ? SANCTIONED[0] : i < 5 ? SANCTIONED[1] : null;
    const reason: ReportReason = sanction ? sanction.reason : pick(rr, REASONS);
    const subjectKind = sanction ? "member" as const : kind;
    const subject = sanction ? sanction.handle
      /* ⚑ and never a sanctioned member: their reports are the ones that put
         them there, and a stray fourth made the card say "three" over four rows.
         A count on a card and the rows under it cannot disagree. */
      : kind === "member" ? pick(rr, HANDLES.filter((h) => !SANCTIONED.some((x) => x.handle === h)))
      : kind === "brick" ? pick(rr, WRITTEN_BY_PEOPLE).code
      : kind === "room" ? (pick(rr, SOCIETIES) as { id: string }).id
      /* a verification report is about the tick on a job, so it names the job */
      : kind === "verification" ? pick(rr, WRITTEN_BY_PEOPLE).code
      : pick(rr, HANDLES);
    REPORTS.push({
      id: `rep-${i}`, reporter: pick(rr, HANDLES),
      subjectKind, subject,
      reason,
      /* ⚑ AND THREE IDENTICAL SENTENCES IN A ROW WOULD BE WORSE THAN THE
         contradiction they replaced: `TEXTS` is keyed by reason, so the three
         reports behind one restriction all read the same words. A sanction's
         evidence is three separate people describing three separate incidents. */
      text: sanction ? SANCTION_TEXT[sanction.state][i % 3] ?? TEXTS[reason] : TEXTS[reason],
      /* ⚑ AND THEY ARE DATED BEFORE THE SANCTION THEY CAUSED. My first version
         put one of Dmitri's three reports on 10 Sep and restricted him on
         31 Aug — a report filed nine days after the restriction it produced,
         which is the same class of fault as the one it was fixing. The window
         is read from the member's own row. */
      at: sanction ? sanctionAt(sanction.handle) - (2 + (i % 3) * 9) * DAY : NOW - int(rr, 1, 120) * DAY,
      state: sanction ? sanction.state
        : pick(rr, ["open", "open", "open", "dismissed", "appealed"] as const),
    });
  }
  const disputedBricks = BRICKS.filter((b) => b.state === "disputed");
  disputedBricks.forEach((b, i) => {
    const d: Dispute = {
      id: `dis-${b.code}`, brick: b.code, raisedBy: b.issuer, against: b.holder!,
      at: (b.deliveredAt ?? b.postedAt) + 2 * DAY,
      criteria: b.criteria.map((c) => ({
        id: c.id, claim: c.text,
        evidence: c.status === "failed"
          ? "Issuer: the delivered artefact does not satisfy this line. Holder: the line is ambiguous and was countered before claiming."
          : "Both parties agree this line is met. Not in issue.",
        finding: i % 3 === 0 ? (c.status === "failed" ? "failed" : "met") : undefined,
      })),
      arbitrator: i % 3 === 0 ? "meridian" : null,
      state: i % 3 === 0 ? "decided" : i % 3 === 1 ? "evidence" : "open",
      outcome: i % 3 === 0 ? pick(rr, ["released", "returned", "split"] as const) : undefined,
      decidedAt: i % 3 === 0 ? NOW - int(rr, 1, 30) * DAY : undefined,
      decidedBy: i % 3 === 0 ? "meridian" : undefined,
    };
    DISPUTES.push(d);
    b.disputeId = d.id;
  });
  for (let i = 0; i < 12; i++) {
    const a = pick(rr, HANDLES); let b = pick(rr, HANDLES);
    while (b === a) b = pick(rr, HANDLES);
    BLOCKED_PAIRS.push({ a, b, at: NOW - int(rr, 1, 200) * DAY, by: a });
  }
  for (let i = 0; i < 22; i++) {
    RATE_LIMITS.push({
      id: `rl-${i}`, handle: pick(rr, HANDLES), at: NOW - int(rr, 1, 40) * DAY,
      mechanism: pick(rr, ["post", "message", "claim", "report"] as const),
      cap: pick(rr, [20, 40, 12, 5] as const), window: pick(rr, ["1h", "24h", "7d"] as const),
    });
  }
  const KINDS = ["admission", "removal", "restriction", "promotion", "archival", "invitation", "dispute-decision", "post", "rate-limit"] as const;
  for (let i = 0; i < 80; i++) {
    const scope = chance(rr, 0.55) ? pick(rr, SOCIETIES).id : "platform";
    const kind = pick(rr, KINDS);
    ADMIN_TRAIL.push({
      id: `ae-${i}`, at: NOW - int(rr, 1, 260) * DAY,
      actor: pick(rr, HANDLES), subject: pick(rr, HANDLES), scope, kind,
      detail: {
        admission: "Admitted on a numeric bar. The failed clauses of two other applicants were named to them.",
        removal: "Removed. Completed and verified rows remain in place and marked.",
        restriction: "Barred from taking new bricks. May finish the ones already held.",
        promotion: "Promoted to admin.",
        archival: "Thread archived. No delete path exists.",
        invitation: "Invitation issued against a private code resolving to one room.",
        "dispute-decision": "Released to the holder. A person decided; no automated check may conclude this.",
        post: "Posted a brick into the room.",
        "rate-limit": "Cap fired: 40 messages per hour. Recorded as a row.",
      }[kind],
    });
  }
  ADMIN_TRAIL.push({
    id: "ae-roland", at: NOW - 41 * DAY, actor: "pantara", subject: "roland", scope: "platform",
    kind: "removal", detail: "Removed for a reciprocal verification ring, upheld on appeal by a different reviewer. Their 31 completed and verified rows remain on the record of everybody who dealt with them, marked.",
  });
  ADMIN_TRAIL.sort((a, z) => z.at - a.at);
}

/* ── The Clerk ───────────────────────────────────────────────────────────── */

export const FORMS: Form[] = [
  {
    id: "f-eng-001", name: "Engineering services — fixed scope, England and Wales",
    solicitor: "R. Ashby-Hale", firm: "Meridian Counsel LLP",
    signedAt: NOW - 220 * DAY, jurisdiction: "England and Wales",
    scope: "Fixed-scope engineering services between two business parties. Not for consumers, land, litigation, personal data processing or subcontracting.",
    reviewExpiry: NOW + 145 * DAY,
    clauses: [
      { id: "c1", heading: "Services", category: "general", body: "The Supplier shall perform the services described in Schedule 1 ({{brick_title}}, reference {{brick_code}}).", hash: "8f2a10" },
      { id: "c2", heading: "Acceptance", category: "general", body: "The services are accepted when each criterion in Schedule 2 is met. Acceptance of one criterion does not imply acceptance of another.", hash: "c41d92" },
      { id: "c3", heading: "Fees", category: "payment", body: "The Customer shall pay {{consideration_total}} in the components set out in Schedule 3, each component settling independently.", hash: "2b77e0", givesRightTo: "holder" },
      { id: "c4", heading: "Payment terms", category: "payment", body: "Sums fall due {{payment_days}} days after acceptance. Where that day is not a business day in {{jurisdiction}}, payment falls due on the next business day.", hash: "9a0c31", givesRightTo: "holder" },
      { id: "c5", heading: "Termination for convenience", category: "termination", body: "The Customer may terminate on {{notice_days}} days' written notice. Fees accrued to the date of termination remain payable.", hash: "55ef18", givesRightTo: "issuer" },
      { id: "c6", heading: "Termination for material breach", category: "termination", body: "Either party may terminate immediately on material breach not remedied within {{cure_days}} days of notice.", hash: "71bb04" },
      { id: "c7", heading: "Intellectual property", category: "ip", body: "All intellectual property in the deliverables vests in the Customer on payment in full. The Supplier retains rights in pre-existing materials and grants a perpetual licence to use them in the deliverables.", hash: "3c8a76", givesRightTo: "issuer" },
      { id: "c8", heading: "Limitation of liability", category: "liability", body: "Each party's aggregate liability is limited to {{liability_cap}}. Neither party excludes liability for death, personal injury or fraud.", hash: "e0142d" },
      { id: "c9", heading: "Change control", category: "change-control", body: "No change to the criteria in Schedule 2 is effective unless recorded against reference {{brick_code}} and agreed by both parties.", hash: "aa39c5" },
      { id: "c10", heading: "Governing law", category: "governing-law", body: "This agreement is governed by the law of England and Wales and the parties submit to the exclusive jurisdiction of its courts.", hash: "6d51f9" },
      { id: "c11", heading: "Members' terms", category: "general", body: "The wording agreed between the parties is set out in Schedule 4. Schedule 4 is descriptive and does not vary the operative terms of this agreement.", hash: "1f9b82" },
    ],
  },
  {
    id: "f-audit-002", name: "Security review engagement — England and Wales",
    solicitor: "R. Ashby-Hale", firm: "Meridian Counsel LLP",
    signedAt: NOW - 300 * DAY, jurisdiction: "England and Wales",
    scope: "Security review of software by an independent firm. Not for consumers or foreign counterparties.",
    reviewExpiry: NOW - 18 * DAY,   /* past its expiry — unreachable by assembly */
    clauses: [],
  },
  {
    id: "f-intro-003", name: "Introduction terms — consenting subject",
    solicitor: "P. Nwachukwu", firm: "Meridian Counsel LLP",
    signedAt: NOW - 90 * DAY, jurisdiction: "England and Wales",
    scope: "A priced introduction where the subject has consented in a row written beforehand.",
    reviewExpiry: NOW + 275 * DAY,
    clauses: [
      { id: "i1", heading: "The introduction", category: "general", body: "The Introducer shall introduce the Customer to {{subject_handle}}, who has consented in the row recorded at {{consent_row}}.", hash: "77aa01" },
      { id: "i2", heading: "Fee", category: "payment", body: "The fee is {{intro_fee}}, payable on the introduction and not on its outcome.", hash: "b2c3d4", givesRightTo: "holder" },
      { id: "i3", heading: "Governing law", category: "governing-law", body: "England and Wales.", hash: "6d51f9" },
    ],
  },
];

export const INTAKE_QUESTIONS = [
  { question: "Does the engagement involve processing personal data?", disqualifying: true },
  { question: "Will any part of the work be subcontracted?", disqualifying: true },
  { question: "Is either party established outside England and Wales?", disqualifying: true },
  { question: "Is either party a consumer rather than a business?", disqualifying: true },
  { question: "Does the engagement concern land or an interest in land?", disqualifying: true },
  { question: "Is there existing or contemplated litigation between the parties?", disqualifying: true },
];

const contractBrick = BRICKS.find((b) => b.holder === ME && b.state === "held") ?? BRICKS[0];

export const CONTRACTS: Contract[] = [
  {
    id: "ct-1", brick: contractBrick.code, form: "f-eng-001", path: "agreed", version: 3,
    createdAt: NOW - 9 * DAY,
    slots: {
      brick_title: { value: contractBrick.title, source: "bricks.title" },
      brick_code: { value: contractBrick.code, source: "bricks.code" },
      consideration_total: { value: `£${contractBrick.consideration.reduce((s, p) => s + p.gbp, 0).toLocaleString("en-GB")}`, source: "consideration.gbp — summed" },
      payment_days: { value: "14", source: "allowed values: 7 · 14 · 30" },
      jurisdiction: { value: "England and Wales", source: "allowed values: England and Wales" },
      notice_days: { value: "30", source: "allowed values: 14 · 30 · 60" },
      cure_days: { value: "14", source: "allowed values: 7 · 14 · 30" },
      liability_cap: { value: "the fees paid in the twelve months preceding the claim", source: "allowed values: 2 fixed forms" },
    },
    schedule: [
      "Depth is 128. Neither party will treat depth 64 as satisfying criterion 1.",
      "The scope hash in any report must match the commit named on the brick.",
      "Zurich week (9–12) is excluded from the delivery window.",
    ],
    checks: [
      { id: "weekend-deadline", name: "Weekend and bank holiday deadlines", blocking: false, passed: false, detail: "Payment falls due 14 days after acceptance. If accepted on 24 Dec 2026 that is 7 Jan 2027, which is a business day. If accepted on 21 Dec 2026 it is 4 Jan 2027 — a bank holiday substitute day in England and Wales. Clause 4 already rolls forward, so nothing here needs changing." },
      { id: "defined-unused", name: "Terms defined but unused, or used but undefined", blocking: false, passed: true, detail: "Eleven defined terms, all used. No undefined term appears in the operative clauses." },
      { id: "date-arithmetic", name: "Date arithmetic", blocking: false, passed: true, detail: "Notice 30d, cure 14d, payment 14d. No period runs past the deadline on the brick." },
      { id: "orphan-reference", name: "Orphaned cross references", blocking: false, passed: true, detail: "Schedules 1–4 all exist and all are referenced." },
      { id: "figure-agreement", name: "Every figure agrees with the record", blocking: true, passed: true, detail: `£${contractBrick.consideration.reduce((s, p) => s + p.gbp, 0).toLocaleString("en-GB")} in clause 3 matches the sum of the consideration rows on ${contractBrick.code} byte for byte.` },
    ],
    changes: [
      { id: "tc-1", clause: "c5", current: "30 days' written notice", proposed: "60 days' written notice", rule: "Playbook: where the holder has no other open brick, notice is 60 days.", by: contractBrick.holder ?? ME, at: NOW - 3 * DAY, state: "open" },
      { id: "tc-2", clause: "c8", current: "the fees paid in the twelve months preceding the claim", proposed: "twice the fees paid in the twelve months preceding the claim", rule: "Playbook: liability cap tracks the security domain's median exposure.", by: contractBrick.issuer, at: NOW - 2 * DAY, state: "rejected" },
    ],
    signatures: [
      { handle: contractBrick.issuer, at: NOW - DAY, versionHash: "sha256:3f9c…a10b", ip: "82.14.  .  " },
    ],
    hash: "sha256:3f9c2b81d4e0a77c5519bb0c2f4e88d1a10b",
    clerkSilenced: false,
    retentionDays: 180,
  },
];

/* ── Premium metering ────────────────────────────────────────────────────── */

/* Stated rather than computed, like every other constant in this product. */
export const CLERK_PRICE = { perCall: 8, perMinute: 1 };

export const METERING: MeteringRow[] = [];
{
  const rr = mulberry(0x3e11);
  for (let i = 0; i < 240; i++) {
    METERING.push({
      id: `mt-${i}`, handle: chance(rr, 0.34) ? ME : pick(rr, HANDLES),
      at: NOW - int(rr, 0, 30) * DAY,
      meter: "analyst",
      kind: pick(rr, ["analyst-question", "analyst-question", "search", "decomposition", "delegated-action", "route-request"] as const),
      cost: int(rr, 1, 4),
    });
  }

  /* I3 · A CALL COSTS A FIXED AMOUNT PLUS A PER-MINUTE AMOUNT, and both are
     written as their own rows so a bill can be read back line by line. The
     fixed part is charged when the call opens; the minutes when it ends. */
  for (const c of CALLS) {
    if (!c.clerk.on || c.state !== "done") continue;
    const minutes = Math.max(1, Math.round((c.end - c.start) / 60_000));
    METERING.push({
      id: `mtc-${c.id}-f`, handle: c.requester, at: c.start,
      meter: "clerk", kind: "clerk-call", cost: CLERK_PRICE.perCall, call: c.id,
    });
    METERING.push({
      id: `mtc-${c.id}-m`, handle: c.requester, at: c.end,
      meter: "clerk", kind: "clerk-minute", cost: minutes * CLERK_PRICE.perMinute,
      call: c.id, minutes,
    });
  }

  /* ⛔ ROUND THREE §S3 · THE POOL HAD FOUR SPENDERS AND TWO METERS.
     `/seo` prices a full read at 12 credits "out of the same pool the Analyst
     and the Clerk spend", and a flow step that reads a market spends from it
     too — and neither could appear on `/premium`'s account of where the credits
     went, because METERING only ever wrote analyst and clerk rows. A member who
     ran a scan could not find the charge. Both write rows now, at the prices
     their own surfaces quote, so the tab that TAKES the credits and the tab
     that ACCOUNTS for them cannot disagree about what the pool is for.

     `SEO_PRICE.scan` is `PRICE.seoScan` restated here rather than imported,
     because `credits.ts` reads METERING and importing it back would be a cycle.
     ⛔ The two are asserted equal at the bottom of `credits.ts`, so they cannot
     drift silently — which is the whole reason a price is stated once. */
  /* ⛔ AND THE VOLUME IS TUNED AGAINST THE ALLOWANCE, because the first pass
     at it was not: 44 seo rows and 52 flow rows took ines to 468 spent of 360,
     so the rail read "low" and 0 left on EVERY route in the product, and the
     walk caught 53 of them. A seeded member who is permanently out of credits
     is a product that always looks broken. 171 + 36 + 61 of 360 leaves about a
     quarter, which is a member who uses the thing and has room to keep using
     it. */
  const SEO_SCAN = 12;
  const sr = mulberry(0x5e0a);
  for (let i = 0; i < 26; i++) {
    const whole = chance(sr, 0.25);
    METERING.push({
      id: `mts-${i}`, handle: chance(sr, 0.3) ? ME : pick(sr, HANDLES),
      at: NOW - int(sr, 0, 30) * DAY,
      meter: "seo",
      kind: whole ? "seo-scan" : "seo-market",
      cost: whole ? SEO_SCAN : int(sr, 1, 3),
    });
  }

  /* A flow run costs the sum of its steps, which is why there is no per-run
     price constant anywhere in this product — see the note in `credits.ts`. The
     ledger on `/flows` renders the same arithmetic against the same runs; this
     writes the charge into the account so the two halves meet. */
  const fr = mulberry(0x5e0b);
  for (let i = 0; i < 30; i++) {
    const steps = int(fr, 2, 7);
    METERING.push({
      id: `mtf-${i}`, handle: chance(fr, 0.3) ? ME : pick(fr, HANDLES),
      at: NOW - int(fr, 0, 30) * DAY,
      meter: "flows",
      kind: chance(fr, 0.7) ? "flow-run" : "flow-step",
      cost: steps * int(fr, 1, 2),
    });
  }
}


/* ── The Analyst ─────────────────────────────────────────────────────────── */

export const ANALYST_OPENING: AnalystTurn[] = (() => {
  const objective = "I want to launch a settlement layer for physical commodity delivery on mainnet in twelve weeks.";
  /* ⛔ ROUND NINE · ONE PRICE, FROM THE SAME ROWS THE REFUSAL COUNTS.
     These priced off the whole-DOMAIN median while `working.ts` computed the
     refusal off the TYPE's settlements, so the trail said "no price, 2 settled"
     and the row twelve pixels below printed £34.9k — and the headline total
     included it. Two of them also carried bare `* 1.6` and `* 0.7` multipliers
     with nothing behind them, on the one surface whose entire argument is that
     every figure traces to rows. Both are gone: a full audit and an indexer are
     their own registry types with their own settlements. */
  const priceOf = (d: DomainId, t: string) => typePrice(d, t).gbp;
  const drafts = [
    { seq: 1, typeCode: "PROTO.SOL.CORE", domain: "PR" as const, title: "Settlement core with partial-fill accounting", openingPrice: priceOf("PR", "PROTO.SOL.CORE"), dependsOn: [] },
    { seq: 2, typeCode: "TOKEN.MECH", domain: "TK" as const, title: "Fee mechanism under adversarial ordering", openingPrice: priceOf("TK", "TOKEN.MECH"), dependsOn: [1] },
    { seq: 3, typeCode: "SEC.FUZZ", domain: "SC" as const, title: "Stateful invariant suite against the core", openingPrice: priceOf("SC", "SEC.FUZZ"), dependsOn: [1] },
    { seq: 4, typeCode: "SEC.AUDIT.FULL", domain: "SC" as const, title: "Full review of the settlement core", openingPrice: priceOf("SC", "SEC.AUDIT.FULL"), dependsOn: [1, 3] },
    { seq: 5, typeCode: "LEG.EW.TOKEN", domain: "LE" as const, title: "Token issuance opinion, England and Wales", openingPrice: priceOf("LE", "LEG.EW.TOKEN"), dependsOn: [] },
    { seq: 6, typeCode: "PROTO.INDEX", domain: "PR" as const, title: "Reorg-tolerant indexer, depth 128", openingPrice: priceOf("PR", "PROTO.INDEX"), dependsOn: [1] },
    { seq: 7, typeCode: "FE.APP.SURFACE", domain: "FE" as const, title: "Position surface against the deployed core", openingPrice: priceOf("FE", "FE.APP.SURFACE"), dependsOn: [1, 6] },
    { seq: 8, typeCode: "INFRA.RELEASE", domain: "IN" as const, title: "Release pipeline with a stated rollback condition", openingPrice: priceOf("IN", "INFRA.RELEASE"), dependsOn: [4] },
    { seq: 9, typeCode: "GAP.MEV.POLICY", domain: "PR" as const, title: "Ordering policy for the sequencer — no registry type fits", openingPrice: 0, dependsOn: [2], gap: true },
  ];
  return [
    { id: "a0", at: NOW - 41 * 60_000, role: "member", body: objective },
    {
      id: "a1", at: NOW - 40 * 60_000, role: "analyst", metering: 3,
      body: "Nine bricks, ordered. Eight map onto the registry. The ninth does not, and I have written a flagged gap row rather than forcing it into a type that does not fit. Opening prices come from settled comparables of the same type, adjusted for nothing yet — tell me the jurisdiction and the urgency and I will adjust them and show you what moved.",
      drafts,
      provenance: [
        { label: "opening prices", table: "bricks · state = settled", ids: settled.slice(0, 6).map((b) => b.code) },
        { label: "type registry", table: "registry_types", ids: drafts.map((d) => d.typeCode) },
        /* ⛔ ROUND 38 · N5 · THIS READ `bricks.depends_on` AND THE GATE FOUND
           IT ON ITS FIRST RUN. *Round 24's row requires the Analyst to say what
           its claim is MADE OF — it does not require a column name, and a
           member cannot do anything with one.* **Its two siblings on this same
           panel were already written in words** (`bricks · state = settled`),
           *so this line was the odd one out rather than the pattern.* */
        { label: "sequence", table: "bricks · what each one waits on", ids: ["1→3→4", "1→6→7", "4→8"] },
      ],
    },
    { id: "a2", at: NOW - 33 * 60_000, role: "member", body: "Who has actually delivered the audit half of this?" },
    {
      id: "a3", at: NOW - 32 * 60_000, role: "analyst", metering: 2,
      body: "Ranked on completion and verification rows, not on what anybody wrote about themselves. I am naming the work that placed each one where it is.",
      provenance: [
        { label: "ranking inputs", table: "bricks · verified + settled", ids: verified.filter((b) => b.domain === "SC").slice(0, 5).map((b) => b.code) },
        { label: "both parties ticked", table: "approvals · one row per side, issuer ≠ holder", ids: ["enforced at write"] },
      ],
    },
    { id: "a4", at: NOW - 21 * 60_000, role: "member", body: "What does the record say about how long the opinion will take?" },
    {
      id: "a5", at: NOW - 20 * 60_000, role: "analyst", metering: 1,
      body: "It does not say. Eleven legal bricks have settled and only four carry a claim date, which is not enough to give you a median I would stand behind. What I can tell you is that of those four, none was claimed inside six days of posting.",
      refusal: "Sample under the threshold. I am not going to compute a median over four rows and print it as if it were a market.",
      provenance: [{ label: "legal settlements", table: "bricks · domain = LE · state = settled", ids: settled.filter((b) => b.domain === "LE").slice(0, 4).map((b) => b.code) }],
    },
    { id: "a6", at: NOW - 11 * 60_000, role: "member", body: "Draft the brief for the core contract." },
    {
      id: "a7", at: NOW - 10 * 60_000, role: "analyst", generated: true, metering: 2,
      body: "Below is writing, not a claim from the record. It was drafted against the jobs your venture already has, and it will not reach the Market until you authorise it.\n\nThe settlement core holds positions as claims against delivered lots rather than against a token balance. Partial fill is the normal case, not an exception: a lot may be delivered against several claims, and a claim may be satisfied from several lots. The contract must therefore keep a per-lot remainder and a per-claim remainder, and must never permit their sum to drift from the recorded total.\n\nUpgrade path is a two-step timelock with a public queue. Anything that can change accounting is behind it.",
    },
  ];
})();
