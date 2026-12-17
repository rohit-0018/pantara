// Pantara AI's check of a delivery (Checklist 59.4, design/53): what can be checked without opening the work, against what was agreed.
// Every check ticked by the worker, something handed over, and on time. It never confirms by itself: a pass lets Pantara AI release the
// money only within the owner's limits (studio.releaseChecked); anything else waits for the owner, and 3 days without an answer approves it.
export type DeliveryFacts = { criteria: number; holderTicks: number; note: boolean; link: boolean; file: boolean; deliveredAt: Date; deadline: Date | null };
export type DeliveryCheck = { pass: boolean; lines: { ok: boolean; says: string }[] };

export function checkDelivery(f: DeliveryFacts): DeliveryCheck {
  const came = [f.file && "a file", f.link && "a link", f.note && "a note"].filter(Boolean) as string[];
  const lines = [
    f.criteria ? { ok: f.holderTicks >= f.criteria, says: `They ticked ${f.holderTicks} of ${f.criteria} ${f.criteria === 1 ? "check" : "checks"}.` } : { ok: false, says: "No checks were written, so you judge it against the description." },
    { ok: came.length > 0, says: came.length ? `It came with ${came.join(" and ")}.` : "Nothing came with it: no file, link or note." },
    { ok: !f.deadline || f.deliveredAt <= f.deadline, says: !f.deadline ? "No deadline was set." : f.deliveredAt <= f.deadline ? "Delivered on time." : "Delivered after the deadline." },
  ];
  return { pass: lines.every((l) => l.ok), lines };
}

/** The check in one line for a notice: "Pantara AI checked it: all 3 checks ticked, a link came with it, on time." */
export const checkWords = (c: DeliveryCheck) => `${c.pass ? "Every check passed" : "Not every check passed"}. ${c.lines.map((l) => l.says).join(" ")}`;
