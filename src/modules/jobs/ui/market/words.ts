// The Market's sentences that are worked out from a row or a count, kept apart from the components that print them.

/** The description less what the title already said (and, on a demo row, less the line the demo mark already says): null when nothing is left. */
export function briefOf(title: string, description: string | null, demo = false) {
  if (!description) return null;
  let d = description.trim();
  const t = title.trim().replace(/[.!?]+$/, "");
  if (d.toLowerCase().startsWith(t.toLowerCase())) d = d.slice(t.length).replace(/^[\s.:;,–—-]+/, "");
  if (demo) d = d.replace(/^Demonstration row\.?\s*/i, "");
  d = d.trim();
  return d.length > 2 ? d : null;
}

/** A reading's head (prototype · LENSES question and fact): its one figure, what the figure is, and the rule that fills it. `taken` is
 *  what the re-cut jobs took off their price, formatted, when any did. */
export function lensWords(lens: "fits" | "recut" | "quiet" | "soon" | "funded", n: number, taken: string | null): { figure: string; label: string; fact: string } {
  const jobs = n === 1 ? "job" : "jobs";
  if (lens === "fits") return { figure: String(n), label: `open ${jobs} in your fields`, fact: "Open jobs in the fields your company has worked in, as its profile says, less its own. Under each in the shelf, what on your record it fits." };
  if (lens === "recut") return taken
    ? { figure: taken, label: `taken off these ${n} ${jobs}`, fact: "Posted again after nobody took them. Where the price came down, the card says what it was before." }
    : { figure: String(n), label: `${jobs} posted again`, fact: "Posted again after nobody took them. None of these was cut in price." };
  if (lens === "funded") return { figure: String(n), label: `funded ${jobs}`, fact: "The poster paid the whole job in and Pantara holds it: the money is there before you start, and it is released when you both confirm the work." };
  if (lens === "quiet") return { figure: String(n), label: `${jobs} nobody has opened`, fact: "Opened by nobody but the company that posted them. The first to read one reads it alone." };
  return { figure: String(n), label: `${jobs} due within 7 days`, fact: "Open, and due within the week: the soonest first is the order to read them in." };
}
