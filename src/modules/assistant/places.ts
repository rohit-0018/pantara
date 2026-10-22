// Every place in Pantara, grouped by what a member came to do: Home lists them for a member, Welcome for a stranger (a private place
// sends a stranger to sign in and back). Each group has a colour; a place's name is set in the deep shade so it reads on paper.
export const PLACES: { group: string; paths: string[] }[] = [
  { group: "Find work", paths: ["/market", "/market/saved", "/directory", "/search"] },
  { group: "Do the work", paths: ["/work", "/jobs/new", "/studio", "/projects"] },
  { group: "Get paid", paths: ["/money", "/premium"] },
  { group: "Talk to people", paths: ["/inbox", "/wire", "/notifications"] },
  { group: "Know the market", paths: ["/prices", "/race", "/network", "/seo", "/assistant"] },
  { group: "Belong somewhere", paths: ["/societies", "/record"] },
  { group: "Run your account", paths: ["/settings", "/help", "/trust", "/promises"] },
];
export const PLACE_HUE = ["var(--color-d-pr)", "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-sc)", "var(--color-d-in)", "var(--color-d-gr)", "var(--color-d-cm)"];
// each place's name in its group's colour, as the prototype sets them; the deep shade, so it reads on paper
export const PLACE_INK = PLACE_HUE.map((h) => h.replace(")", "-deep)"));
