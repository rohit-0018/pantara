// What a sign-in gate says: where the member was going, in words, and what signing in gives there (SPEC §Signed out · 6, 7).
import { guideFor } from "@/modules/assistant/guide";

/** "a, b, and c", each in lower case as it sits mid-sentence. */
const listed = (xs: string[]): string => { const w = xs.map((x) => x.charAt(0).toLowerCase() + x.slice(1)); return w.length > 1 ? `${w.slice(0, -1).join(", ")}, and ${w.at(-1)}` : w[0] ?? ""; };

/** The destination named as the place a member knows it by, never as a raw path, and what signing in gives there: the first two things
 *  its guide says a member can do (SPEC §Signed out · 6). Operator screens are never named to a stranger (walkthrough B13). */
export const gateLead = (path: string): string => {
  if (/^\/ops(\/|$|\?)/.test(path)) return "Sign in to open that page; you land there straight after.";
  const g = guideFor(path);
  if (g?.path === "/verify") return "Sign in to confirm your email.";
  const named = !g ? "that page" : g.path.includes(":") ? `the ${g.name.toLowerCase()} ${decodeURIComponent(path.split("?")[0]!.split("/").filter(Boolean).at(-1) ?? "")}` : g.name; // a job or a record is named by its code
  const gives = g?.can.length ? ` There you can ${listed(g.can.slice(0, 2))}.` : "";
  return `Sign in to open ${named}; you land there straight after.${gives}`;
};

