// accounts.saveLinks / draftWorkCard / decideImportedLine / takeProviderProfile — a person's links and the work card drafted from them
// (client checklist, items 80.5 and 81). Every drafted line arrives marked "Said by them" with who could confirm it; nothing reaches the
// card until the person keeps it, and a kept line still says where it came from.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { openIdentity } from "@/core/login-flow";
import { signFor } from "@/core/secret";
import { LINK_KINDS, CONFIRM_HINT, READABLE, normaliseLink, type LinkKind } from "../links";

const linkText = z.string().trim().max(300).optional();
export const SaveLinksInput = z.object({ website: linkText, x: linkText, github: linkText, instagram: linkText, linkedin: linkText });

export const saveLinks = defineAct({
  name: "accounts.saveLinks",
  input: SaveLinksInput,
  requires: "verified",
  rate: { gate: "seo.scan", subject: (_, a) => a.personId }, // each save reads the pages and asks the model (QA 18 Dec E-IND1)
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const kept: LinkKind[] = [];
    for (const kind of LINK_KINDS) {
      const raw = input[kind];
      if (raw === undefined) continue;
      if (!raw) { await tx.deleteFrom("person_links").where("person_id", "=", actor.personId).where("kind", "=", kind).execute(); continue; }
      const url = normaliseLink(kind, raw);
      if (!url) throw new Refused(kind === "website" ? "That website address does not read as one. Try it as yoursite.com." : `That is not a ${kind === "x" ? "X" : kind === "github" ? "GitHub" : kind === "instagram" ? "Instagram" : "LinkedIn"} address or name.`, "bad-link", { field: kind });
      await tx.insertInto("person_links").values({ person_id: actor.personId, kind, url })
        .onConflict((oc) => oc.columns(["person_id", "kind"]).doUpdateSet({ url, read_at: null, read_problem: null })).execute();
      kept.push(kind);
    }
    await emit({ name: "person.links_saved", subjectType: "person", subjectId: actor.personId, data: { kinds: kept } });
    return did(kept.length ? "Links saved." : "Nothing to save.", { href: "/start?step=links" });
  },
});

const Line = z.object({ part: z.enum(["headline", "bio"]), body: z.string().trim().min(1).max(600), kind: z.enum(LINK_KINDS), url: z.string().max(300) });
export const DraftWorkCardInput = z.object({
  lines: z.array(Line).max(6),
  /** what reading each page came to: read, or the plain problem */
  reads: z.array(z.object({ kind: z.enum(LINK_KINDS), problem: z.string().max(300).nullable() })).max(LINK_KINDS.length).default([]),
});

export const draftWorkCard = defineAct({
  name: "accounts.draftWorkCard",
  input: DraftWorkCardInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const links = await tx.selectFrom("person_links").select(["kind", "url"]).where("person_id", "=", actor.personId).forUpdate().execute();
    const mine = new Map(links.map((l) => [l.kind, l.url]));
    // a line may only come from one of the person's own public pages, never LinkedIn's (item 80.5)
    const lines = input.lines.filter((l) => READABLE.includes(l.kind) && mine.has(l.kind));
    for (const r of input.reads) if (mine.has(r.kind)) await tx.updateTable("person_links").set({ read_at: new Date(), read_problem: r.problem }).where("person_id", "=", actor.personId).where("kind", "=", r.kind).execute();
    await tx.deleteFrom("imported_lines").where("person_id", "=", actor.personId).where("state", "=", "suggested").execute(); // a new draft replaces the last one
    if (lines.length) await tx.insertInto("imported_lines").values(lines.map((l) => ({
      id: uuidv7(), person_id: actor.personId, part: l.part, body: l.body, source_kind: l.kind, source_url: mine.get(l.kind)!, said_by_them: true, confirm_hint: CONFIRM_HINT[l.kind],
    }))).execute();
    await emit({ name: "person.card_drafted", subjectType: "person", subjectId: actor.personId, data: { lines: lines.length } });
    return did(lines.length ? "Pantara AI drafted your work card from your pages. Keep what is right." : "Your pages did not say enough to draft from. Write your card yourself in Settings.", { href: "/start?step=links" });
  },
});

export const decideImportedLine = defineAct({
  name: "accounts.decideImportedLine",
  input: z.object({ id: z.string().uuid(), keep: z.boolean() }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const l = await tx.selectFrom("imported_lines").selectAll().where("id", "=", input.id).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!l) throw new Refused("That line is not yours.", "not-found");
    if (l.state !== "suggested") return did(l.state === "kept" ? "Already on your card." : "Already dropped.");
    await tx.updateTable("imported_lines").set({ state: input.keep ? "kept" : "dropped", decided_at: new Date() }).where("id", "=", l.id).execute();
    if (input.keep) {
      const kind = l.source_kind as LinkKind;
      if (l.part === "headline") await tx.updateTable("persons").set({ headline: l.body.slice(0, 160), headline_said_by: kind, updated_at: new Date() }).where("id", "=", actor.personId).execute();
      else await tx.updateTable("persons").set({ bio: l.body, bio_said_by: kind, updated_at: new Date() }).where("id", "=", actor.personId).execute();
    }
    await emit({ name: input.keep ? "person.line_kept" : "person.line_dropped", subjectType: "person", subjectId: actor.personId, data: { part: l.part, from: l.source_kind } });
    return did(input.keep ? "On your card, marked Said by you until someone confirms it." : "Dropped.", { href: "/start?step=links" });
  },
});

/** Sign in with LinkedIn for name and photo (item 80.5): the name and picture LinkedIn's sign-in returned, and nothing else. */
export const takeProviderProfile = defineAct({
  name: "accounts.takeProviderProfile",
  input: z.object({ identity: z.string().min(20).max(8000) }),
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const id = openIdentity(input.identity);
    if (!id) throw new Refused("That sign-in took too long. Start again.", "bad-ticket");
    const link = await tx.selectFrom("login_links").select("person_id").where("provider", "=", id.provider).where("subject", "=", id.subject).executeTakeFirst();
    if (link && link.person_id !== actor.personId) throw new Refused("That LinkedIn account is connected to another Pantara account.", "taken");
    const set: { name?: string; picture?: string; updated_at: Date } = { updated_at: new Date() };
    if (id.name) set.name = id.name.slice(0, 120);
    // the photo is served through Pantara's own signed address (api/photo), as the page's rules allow no outside picture
    if (id.picture && /^https:\/\//.test(id.picture) && id.picture.length <= 500) set.picture = `photo:/api/photo?u=${encodeURIComponent(id.picture).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}&s=${signFor("photo", id.picture)}`;
    if (!set.name && !set.picture) return did("LinkedIn did not give a name or photo.", { href: "/start?step=links" });
    await tx.updateTable("persons").set(set).where("id", "=", actor.personId).execute();
    await emit({ name: "person.profile_from_provider", subjectType: "person", subjectId: actor.personId, data: { provider: id.provider, name: !!set.name, photo: !!set.picture } });
    return did("Your name and photo came from LinkedIn.", { href: "/start?step=links" });
  },
});
