// Pins in the Studio sidebar (design/29 §Sidebar sections).
import { describe, it, expect, beforeAll, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { create } from "@/modules/projects/acts/project";
import { pin } from "../acts/pin";
import { pinsOf } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

vi.mock("@/core/session", () => ({ viewer: async () => null }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
const job = async (me: Me) => shows(await post({ title: "Pin job", description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string };
const thread = async (me: Me) => { const id = uuidv7(); await db().insertInto("assistant_threads").values({ id, company_id: me.co.id, person_id: me.p.id, title: "t", screen: "/studio", surface: "studio" }).execute(); return id; };

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("pinning in the Studio sidebar", () => {
  it("pins once however often it is asked, lists the latest first, and unpin removes it", async () => {
    const me = await company();
    const a = await thread(me); const b = await thread(me);
    for (const id of [a, a, b]) expect((await pin({ kind: "thread", refId: id, pinned: true }, { actor: me.actor })).ok).toBe(true);
    expect((await pinsOf(me.actor)).thread).toEqual([b, a]);
    expect((await db().selectFrom("studio_pins").select("id").where("person_id", "=", me.p.id).execute())).toHaveLength(2);
    expect((await pin({ kind: "thread", refId: a, pinned: false }, { actor: me.actor })).ok).toBe(true);
    expect((await pin({ kind: "thread", refId: a, pinned: false }, { actor: me.actor })).ok).toBe(true);
    expect((await pinsOf(me.actor)).thread).toEqual([b]);
  });

  it("refuses another person's thread, another company's project and a job the company does not hold", async () => {
    const me = await company(); const other = await company();
    const theirs = await thread(other);
    const j = await job(other);
    const proj = shows(await create({ title: "Theirs", jobIds: [j.jobId] }, { actor: other.actor })) as { id: string };
    for (const [kind, refId] of [["thread", theirs], ["project", proj.id], ["job", j.jobId]] as const) {
      expect((await pin({ kind, refId, pinned: true }, { actor: me.actor })).ok, kind).toBe(false);
    }
    expect((await pinsOf(me.actor))).toEqual({ thread: [], project: [], job: [] });
    expect((await pin({ kind: "job", refId: j.jobId, pinned: true }, { actor: me.actor })).ok).toBe(false);
    expect((await accept({ jobId: j.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await pin({ kind: "job", refId: j.jobId, pinned: true }, { actor: me.actor })).ok).toBe(true);
    expect((await pinsOf(other.actor)).job).toEqual([]);
  });
});
