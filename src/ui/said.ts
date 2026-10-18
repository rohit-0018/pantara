// Small sentences the frame says. A sentence carried across a redirect to the page it lands on, in a cookie that lives a minute and is read once by LastSaid (27 P-6).
// Not httpOnly: the page's own script reads and clears it. It only ever holds words the server wrote, shown as text.
export const SAID_COOKIE = "pantara.said";

/** What opening a notice for another company says on arrival. */
export const switchedWords = (name: string) => `You are acting as ${name} now: this notice is for it. Pages still open for another company will ask you to reload.`;

/** " · 2 unread notices, 1 new message" for a company in the Switch menu; nothing when there is nothing new (27 P-7). */
export function newsOf(c: { unread?: number; messages?: number }): string {
  const parts = [c.unread ? `${c.unread} unread ${c.unread === 1 ? "notice" : "notices"}` : "", c.messages ? `${c.messages} new ${c.messages === 1 ? "message" : "messages"}` : ""].filter(Boolean);
  return parts.length ? ` · ${parts.join(", ")}` : "";
}
