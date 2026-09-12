export interface Surface {
  slug: string; name: string; group: string; section: string;
  objectives: number; blurb: string;
}

/* Seventeen surfaces, 224 objectives. The count on each is the number of
   numbered objectives SPEC.md gives that part. MANIFEST.tsv tracks each one. */
export const SURFACES: Surface[] = [
  { slug: "market",     name: "The Market",     group: "Market",  section: "1 · The Core Business", objectives: 26, blurb: "Where anyone states what they want and anyone states what they will supply." },
  { slug: "analyst",    name: "Pantara Analyst",group: "System",  section: "2 · The System",        objectives: 14, blurb: "The conversation through which most of Pantara is used." },
  { slug: "clerk",      name: "The Clerk",      group: "System",  section: "2 · The System",        objectives: 17, blurb: "Writes the contract for work two members already agreed on." },
  { slug: "trust",      name: "Trust & Safety", group: "System",  section: "2 · The System",        objectives: 11, blurb: "Reports, blocks, restriction, removal, and the delivery dispute." },
  { slug: "onboarding", name: "Onboarding",     group: "Account", section: "3 · The Places",        objectives: 10, blurb: "From arriving to taking a first piece of work." },
  { slug: "wire",       name: "The Wire",       group: "Public",  section: "3 · The Places",        objectives: 18, blurb: "A public feed. Every name carries its owner's confirmed work." },
  { slug: "work",       name: "My Work",        group: "Yours",   section: "3 · The Places",        objectives: 6,  blurb: "Every job taken, ordered by which deadline arrives first." },
  { slug: "record",     name: "My Record",      group: "Yours",   section: "3 · The Places",        objectives: 7,  blurb: "A professional history a member cannot write." },
  { slug: "money",      name: "Money",          group: "Yours",   section: "3 · The Places",        objectives: 7,  blurb: "Owed, owing, settled and held, with one figure across all four." },
  { slug: "inbox",      name: "The Inbox",      group: "Yours",   section: "3 · The Places",        objectives: 8,  blurb: "Private messaging. Rooms nobody sets up." },
  { slug: "workroom",   name: "The Workroom",   group: "Yours",   section: "3 · The Places",        objectives: 16, blurb: "Every call attached to the piece of work it is about." },
  { slug: "consensus",  name: "The Consensus",  group: "Market",  section: "3 · The Places",        objectives: 8,  blurb: "The whole market on one screen, and the questions it cannot answer." },
  { slug: "network",    name: "The Network",    group: "Market",  section: "3 · The Places",        objectives: 22, blurb: "Who has worked with whom. A line only where somebody else confirmed it." },
  { slug: "premium",    name: "Premium",        group: "Account", section: "3 · The Places",        objectives: 16, blurb: "Three plans. The free one is whole." },
  { slug: "life",       name: "Pantara Life",   group: "Public",  section: "4 · SocialFi",          objectives: 14, blurb: "The personal side. Every typed line marked as unchecked." },
  { slug: "race",       name: "The Race",       group: "Market",  section: "4 · SocialFi",          objectives: 10, blurb: "Three boards. A position moves only when somebody else confirms." },
  { slug: "societies",  name: "The Societies",  group: "Public",  section: "5 · The Societies",     objectives: 14, blurb: "Closed groups with their own roster and their own door." },
];

export const GROUPS = ["Yours", "Market", "Public", "System", "Account"] as const;
export const SURFACE_BY_SLUG = Object.fromEntries(SURFACES.map((s) => [s.slug, s]));
export const TOTAL_OBJECTIVES = SURFACES.reduce((s, x) => s + x.objectives, 0);
