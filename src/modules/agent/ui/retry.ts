/** The newest question and its finished answer: the only pair that can be asked again (its text sent as it was) or reworded. */
export function latestPair<T extends { id: string; role: "member" | "assistant"; live?: boolean }>(turns: T[]): { mine: T; reply: T } | null {
  const [mine, reply] = turns.slice(-2);
  return mine?.role === "member" && reply?.role === "assistant" && !reply.live ? { mine, reply } : null;
}
