/** The newest question and its finished answer: the only pair that can be asked again (its text sent as it was) or reworded. */
export function latestPair<T extends { id: string; role: "member" | "assistant"; live?: boolean }>(turns: T[]): { mine: T; reply: T } | null {
  const [mine, reply] = turns.slice(-2);
  return mine?.role === "member" && reply?.role === "assistant" && !reply.live ? { mine, reply } : null;
}

export const memberCount = (turns: { role: string }[]) => turns.filter((t) => t.role === "member").length;
/** How many member turns the conversation holds once this send lands: a Retry or an Edit sends again from where it was. */
export function sentCount<T extends { id: string; role: string }>(turns: T[], redo: string | true | null): number {
  const kept = redo === true ? turns.slice(0, -2) : typeof redo === "string" ? turns.slice(0, Math.max(0, turns.findIndex((x) => x.id === redo))) : turns;
  return memberCount(kept) + 1;
}
