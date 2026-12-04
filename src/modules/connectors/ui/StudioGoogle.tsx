// The composer's Google chip, read for the viewer; nothing when Google is not set up on this host.
import type { Actor } from "@/core/session";
import { googlePort } from "@/core/ports/google";
import { googleConnectionOf } from "../queries";
import { GoogleChip } from "./GoogleChip";

export async function StudioGoogle({ actor, to }: { actor: Actor; to?: string }) {
  if (!googlePort()) return null;
  const c = await googleConnectionOf(actor);
  return <GoogleChip c={c ? { state: c.state, email: c.email } : { state: "none" }} to={to} />;
}
