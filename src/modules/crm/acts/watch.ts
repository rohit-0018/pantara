// Watching for mutuals (design/42 C4; the client: "when I search for a lead, scavenge across platforms to find me mutuals on a continuous basis
// for the next 2 weeks"): a watch runs once now and then every day for 14 days (crm.watch job). Also your topics and the channels you asked for.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { WatchInput, WatchRef, TopicInput, AskChannelInput, CHANNEL_NAME } from "../schema";
import { contactFor } from "./load";

export const WATCH_DAYS = 14;
const LIVE = 20; // watches a person runs at once

export const startWatch = defineAct({
  name: "crm.watch",
  input: WatchInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    let label: string, contactId: string | null = null, target: string | null = null;
    if (input.contactId) {
      const c = await contactFor(tx, actor, input.contactId);
      contactId = c.id; target = c.linked_company_id; label = c.name;
    } else {
      const co = await tx.selectFrom("companies").select(["id", "name"]).where("id", "=", input.companyId!).where("state", "=", "active").executeTakeFirst();
      if (!co) throw new Refused("No such company on Pantara.", "not-found");
      if (co.id === actor.companyId) throw new Refused("That is your own company.", "self");
      target = co.id; label = co.name;
    }
    const live = await tx.selectFrom("crm_watches").select(["id", "contact_id", "target_company_id"]).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!)
      .where("stopped_at", "is", null).where("ends_at", ">", new Date()).execute();
    const same = live.find((w) => (contactId ? w.contact_id === contactId : !w.contact_id && w.target_company_id === target));
    if (same) return did(`You are already watching for ways to ${label}.`, { href: "/contacts/watches" });
    if (live.length >= LIVE) throw new Refused(`${LIVE} watches at once is the ceiling; stop one first.`, "too-many");
    const id = uuidv7();
    const ends = new Date(Date.now() + WATCH_DAYS * 86_400_000);
    await tx.insertInto("crm_watches").values({ id, company_id: actor.companyId!, person_id: actor.personId, contact_id: contactId, target_company_id: target, label, ends_at: ends }).execute();
    await enqueue("crm.watchOne", { watchId: id }, { tx }); // the first look now; the daily run does the rest
    await emit({ name: "watch.started", subjectType: "crm_watch", subjectId: id, data: { contactId, companyId: target } });
    return did(`Watching for ways to ${label} every day for ${WATCH_DAYS} days. Each find is told to you once.`, { href: "/contacts/watches" });
  },
});

export const stopWatch = defineAct({
  name: "crm.unwatch",
  input: WatchRef,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const w = await tx.selectFrom("crm_watches").select(["id", "label", "person_id", "stopped_at"]).where("id", "=", input.watchId).forUpdate().executeTakeFirst();
    if (!w || w.person_id !== actor.personId) throw new Refused("No such watch.", "not-found");
    if (!w.stopped_at) await tx.updateTable("crm_watches").set({ stopped_at: new Date() }).where("id", "=", w.id).execute();
    await emit({ name: "watch.stopped", subjectType: "crm_watch", subjectId: w.id });
    return did(`Stopped watching for ways to ${w.label}. What it found stays.`, { href: "/contacts/watches" });
  },
});

export const addTopic = defineAct({
  name: "crm.addTopic",
  input: TopicInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const topic = input.topic.toLowerCase();
    const n = await tx.selectFrom("crm_topics").select((eb) => eb.fn.countAll<number>().as("n")).where("person_id", "=", actor.personId).executeTakeFirstOrThrow();
    if (Number(n.n) >= 20) throw new Refused("Twenty topics is the ceiling; remove one first.", "too-many");
    await tx.insertInto("crm_topics").values({ person_id: actor.personId, topic }).onConflict((oc) => oc.doNothing()).execute();
    await emit({ name: "topic.added", subjectType: "person", subjectId: actor.personId, data: { topic } });
    return did(`"${topic}" added: posts and articles about it reach Reading.`, { href: "/contacts" });
  },
});

export const removeTopic = defineAct({
  name: "crm.removeTopic",
  input: TopicInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    await tx.deleteFrom("crm_topics").where("person_id", "=", actor.personId).where("topic", "=", input.topic.toLowerCase()).execute();
    await emit({ name: "topic.removed", subjectType: "person", subjectId: actor.personId });
    return did(`"${input.topic}" removed.`, { href: "/contacts" });
  },
});

export const askChannel = defineAct({
  name: "crm.askChannel",
  input: AskChannelInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    await tx.insertInto("crm_channel_asks").values({ person_id: actor.personId, company_id: actor.companyId!, channel: input.channel }).onConflict((oc) => oc.doNothing()).execute();
    await emit({ name: "channel.asked", subjectType: "person", subjectId: actor.personId, data: { channel: input.channel } });
    return did(`Noted: you want ${CHANNEL_NAME[input.channel]} connected. You will hear when it opens.`, { href: "/contacts/channels" });
  },
});
