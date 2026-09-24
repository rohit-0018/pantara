/* ─── ROUND 27 · K4 · THE ADDRESS THAT REACHES A PERSON ─────────────────────
   ⛔ **A SUPPORT ADDRESS IS A COMMITMENT SOMEBODY HAS TO ANSWER, so it is set
   rather than invented** — `PANTARA_MAIL_URL` and `PANTARA_PAYOUT_URL`'s shape
   for the third time this round, and the third time for the same reason. *He
   places the value; the builder does not promise a human on his behalf.* */
export const SUPPORT_ADDRESS = "PANTARA_SUPPORT_ADDRESS";

export function supportAddress(): string | null {
  const v = process.env[SUPPORT_ADDRESS];
  return v && v.includes("@") ? v : null;
}
