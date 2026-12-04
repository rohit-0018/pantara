// What a trip to Google's consent screen came back with, in words (the callback's ?google= word).
const SAYS: Record<string, { tone: "ok" | "no"; says: string }> = {
  connected: { tone: "ok", says: "Google connected. The Studio can now search and read your mail, and draft mail you send yourself." },
  cancelled: { tone: "no", says: "Google was not connected: you said no on Google's screen." },
  scopes: { tone: "no", says: "Google was not connected: leave every box ticked on Google's screen, then try again." },
  expired: { tone: "no", says: "That took too long. Press Connect Google again." },
  failed: { tone: "no", says: "Google did not connect. Try again in a moment." },
};
export const googleSays = (w: string | undefined) => (w ? SAYS[w] ?? null : null);
