"use server";
/* ─── ROUND 28 · L2 · “I am opening a room.” ────────────────────────────────

   ⛔ **THE MAKER IS ITS FIRST MEMBER, AND THAT IS ONE TRANSACTION.** *A room
   with an owner and no roster row is a room its owner is not in — and every
   read in this product asks the roster, not the owner column.*

   ⛔ **`hide_members` DEFAULTS TO `false` AND THE MIGRATION SAYS WHY.** *A room
   that hides its roster is a stronger claim than one that does not, and the
   stronger claim is the one somebody should have to make on purpose.*
   **Creating a room does not quietly make a secret one.**

   ⚑ **AND IT OPENS ON A STATED BAR OF ZERO**, which is the honest default: a
   room anybody may walk into. *`route: 'invitation'` would make a room nobody
   can join through the product, and `'application'` a room with no admin to
   read one — both are rooms whose own door does not work yet.*         */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { refreshSocieties } from "@/lib/db/societies";
import { did, refused, type Did, mustBeVerified } from "./_shape";

/* ⛔ `openARoom`, NOT `createSociety`, AND `npm run acts` NAMED IT. *"named
   after the table — createSociety is a statement, not a sentence a member could
   say."* **Every act in this directory is what a member would say they were
   doing: `takeJob`, `sayToRoom`, `askToBePaid`.** */
export async function openARoom(name: string, blurb: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  /* the id is the label and the label is what every read keys on */
  const label = String(name ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  if (label.length < 3) return refused("Give the room a name of at least three letters.", "refused");
  const what = String(blurb ?? "").trim();
  if (what.length < 8) return refused("Say in a line what the room is for. It is the only thing a stranger reads before deciding.", "refused");

  const at = Date.now();
  const id = uuidv7(at);
  const out = await tx(async (q) => {
    const made = await q<{ id: string }>(
      `insert into societies (id, label, blurb, owner_id, created_at, route,
                              min_delivered, min_standing, hide_members, content_wall,
                              in_directory, cap, curated)
       values ($1::uuid, $2::text, $3::text, $4::uuid, $5::bigint, 'bar',
               0, 0, false, 'members', true, null, false)
       on conflict (label) do nothing
       returning id::text as id`,
      [id, label, what, who.id, at]);
    if (!made.length) return null;
    /* ⛔ AND THE MAKER IS IN IT. See the header. */
    await q(`insert into society_members (society_id, member_id, role, since)
             values ($1::uuid, $2::uuid, 'admin', $3::bigint)`, [made[0].id, who.id, at]);
    return made[0].id;
  });

  if (!out) return refused("There is already a room with that name.", "refused");
  refreshSocieties();
  return did(`${label} is open, and you are its first member.`,
    `societies[${label}]`, { society: label }, `/society/${label}`);
}
