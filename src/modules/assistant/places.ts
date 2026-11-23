// Every place in Pantara, grouped by what a member came to do: Home lists them for a member, Welcome for a stranger (a private place
// sends a stranger to sign in and back). Each group has a colour; a place's name is set in the deep shade so it reads on paper.
// Account doors (Settings, Help, Terms, Notifications, Search) are not places: they sit in the menu under "Your account".
export const PLACES: { group: string; paths: string[] }[] = [
  { group: "Find work", paths: ["/market", "/directory", "/prices"] },
  { group: "Do the work", paths: ["/work", "/jobs/new", "/studio", "/projects"] },
  { group: "Get paid", paths: ["/money", "/premium"] },
  { group: "Talk to people", paths: ["/inbox", "/wire"] },
  { group: "Know the market", paths: ["/network", "/race", "/seo", "/assistant"] },
  { group: "Belong somewhere", paths: ["/societies", "/record"] },
  { group: "Run your account", paths: ["/trust"] },
];
export const PLACE_HUE = ["var(--color-d-pr)", "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-sc)", "var(--color-d-in)", "var(--color-d-gr)", "var(--color-d-cm)"];
// each place's name in its group's colour, as the prototype sets them; the deep shade, so it reads on paper
export const PLACE_INK = PLACE_HUE.map((h) => h.replace(")", "-deep)"));

/** The one plain line a door prints for a place, in the prototype's voice (legacy/src/lib/surfaces.ts `plain`): a sentence, a breath long.
 *  The guide's longer `what` stays for the assistant and "What is this page?". */
export const PLACE_LINE: Record<string, string> = {
  "/": "Your day: what waits on you, at a glance.",
  "/market": "Say what you want, or take what somebody wants done.",
  "/market/saved": "Jobs and searches you kept for later.",
  "/directory": "Every company, ranked by work others confirmed.",
  "/directory/shortlist": "Companies you set aside, side by side.",
  "/prices": "What each kind of work actually settles at.",
  "/work": "Everything you took on, soonest deadline first.",
  "/jobs/new": "Say what you need, the price and the date.",
  "/inbox": "Private messages, and the rooms jobs open.",
  "/inbox/requests": "What others asked of you, and what you asked.",
  "/projects": "Every project you are in, and what each waits on.",
  "/studio": "Say it in a sentence; get it cut into jobs.",
  "/money": "Owed, owing, held and paid.",
  "/premium": "Three plans. The free one is whole.",
  "/record": "Your history. You cannot write a word of it.",
  "/wire": "The public feed. Every name shows confirmed work.",
  "/network": "Who has worked with whom, and who could introduce you.",
  "/societies": "Closed rooms with their own door and their own work.",
  "/societies/new": "Start a room and choose its door.",
  "/race": "Four leaderboards. Only your counterparties can move you.",
  "/seo": "SEO & GEO and each project's analytics, in one place.",
  "/trust": "Report someone, or follow a disagreement.",
  "/assistant": "Ask anything. It answers from work actually finished.",
  "/search": "Find companies, jobs, rooms and messages.",
  "/notifications": "Everything that needs you, newest first.",
  "/settings": "You, your company, sign-in and privacy.",
  "/help": "Common problems answered, or reach a person.",
  "/promises": "The terms, and the version you accepted.",
};
