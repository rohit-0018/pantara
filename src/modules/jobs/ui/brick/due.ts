// A deadline in words, counted the way every card counts it (full days left, full days over), for the clock's first paint.
export function daysLeft(deadline: Date | string, now = Date.now()): number {
  const ms = new Date(deadline).getTime() - now;
  return ms >= 0 ? Math.floor(ms / 86_400_000) : -Math.floor(-ms / 86_400_000);
}

export function dueWords(deadline: Date | string, now = Date.now()): string {
  const d = daysLeft(deadline, now);
  if (d === 0) return new Date(deadline).getTime() >= now ? "Due today" : "Past due";
  return d > 0 ? `${d} ${d === 1 ? "day" : "days"} left` : `${-d} ${d === -1 ? "day" : "days"} over`;
}

export const isPast = (deadline: Date | string, now = Date.now()) => new Date(deadline).getTime() < now;
