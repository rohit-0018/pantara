// What a trip to Google's consent screen came back with, in words (the callback's ?google= word).
const SAYS: Record<string, { tone: "ok" | "no"; says: string }> = {
  connected: { tone: "ok", says: "Google connected. The Studio can now search and read your mail, and draft mail you send yourself." },
  cancelled: { tone: "no", says: "Google was not connected: you said no on Google's screen." },
  scopes: { tone: "no", says: "Google was not connected: leave every box ticked on Google's screen, then try again." },
  expired: { tone: "no", says: "That took too long. Press Connect Google again." },
  failed: { tone: "no", says: "Google did not connect. Try again in a moment." },
};
/** A reply that said the draft waits for Send is followed by its outcome once the card is sent, its own words kept. */
export const afterSend = (text: string, sent: boolean) => (sent && /\b(not|isn'?t) (yet )?sent\b|\bpress(es)? send\b/i.test(text) ? `${text}\n\n**Sent.**` : text);
export const googleSays = (w: string | undefined) => (w ? SAYS[w] ?? null : null);

// What a trip to X's consent screen came back with (the callback's ?x= word).
const X_SAYS: Record<string, { tone: "ok" | "no"; says: string }> = {
  connected: { tone: "ok", says: "X connected. The Studio can now read your posts, mentions and messages, and draft posts and messages you send yourself." },
  cancelled: { tone: "no", says: "X was not connected: you said no on X's screen." },
  scopes: { tone: "no", says: "X was not connected: allow every permission on X's screen, then try again." },
  expired: { tone: "no", says: "That took too long. Press Connect for X again." },
  failed: { tone: "no", says: "X did not connect. Try again in a moment." },
};
export const xSays = (w: string | undefined) => (w ? X_SAYS[w] ?? null : null);

// What a trip to Meta's Embedded Signup came back with (the callback's ?whatsapp= word).
const WA_SAYS: Record<string, { tone: "ok" | "no"; says: string }> = {
  connected: { tone: "ok", says: "WhatsApp connected. New messages to your number reach the Studio from now on; Pantara AI drafts replies you send yourself." },
  cancelled: { tone: "no", says: "WhatsApp was not connected: you stopped on Meta's screen." },
  "no-number": { tone: "no", says: "WhatsApp was not connected: no WhatsApp Business number was shared on Meta's screen. Try again and choose your number." },
  taken: { tone: "no", says: "That number is connected to another Pantara account. Turn it off there first." },
  expired: { tone: "no", says: "That took too long. Press Connect for WhatsApp again." },
  failed: { tone: "no", says: "WhatsApp did not connect. Try again in a moment." },
};
export const whatsappSays = (w: string | undefined) => (w ? WA_SAYS[w] ?? null : null);
