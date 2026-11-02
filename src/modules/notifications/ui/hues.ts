// Each notification category's colour and mark, shared by the page and the rail's peek.
const tok = (k: string) => ({ room: `var(--color-${k}-room)`, deep: `var(--color-${k}-deep)`, solid: `var(--color-${k})` });
export const CATEGORY_HUE: Record<string, { room: string; deep: string; solid: string }> = {
  jobs: tok("d-pr"), money: tok("verified"), messages: tok("d-fe"), vouches: tok("d-cp"), societies: tok("d-gr"),
  projects: tok("d-le"), security: tok("disputed"), system: tok("open"), prices: tok("d-sc"), records: tok("verified"), ops: tok("disputed"), network: tok("d-in"), wire: tok("d-sc"),
};
export const hueOf = (c: string) => CATEGORY_HUE[c] ?? tok("open");
export const ICON = { jobs: "work", messages: "inbox", vouches: "check", societies: "all", projects: "work", security: "bell", system: "bell", prices: "bell", records: "check", ops: "bell", network: "all", wire: "wire" } as const;

