// companies.requestJoin / decideJoinRequest / withdrawJoinRequest — join requests workflow
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify } from "@/core/notify";
import { RequestJoinInput, DecideJoinRequestInput, WithdrawJoinRequestInput } from "../schema";

export type RequestJoinShows = { requestId: string; companyName?: string };

export const requestJoin = defineAct({
  name: "companies.requestJoin",
  input: RequestJoinInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);

    // SPEC §People · join requests: cap of 5 pending requests per person
    const pendingCount = await tx
      .selectFrom("join_requests")
      .select((eb) => eb.fn.countAll<number>().as("c"))
      .where("person_id", "=", actor.personId)
      .where("state", "=", "pending")
      .executeTakeFirstOrThrow();
    if (Number(pendingCount.c) >= 5) {
      throw new Refused("You have 5 pending join requests. Wait for answers or withdraw one.", "too-many-requests");
    }

    if (input.companyId) {
      const company = await tx
        .selectFrom("companies")
        .select(["id", "name", "state"])
        .where("id", "=", input.companyId)
        .executeTakeFirst();
      if (!company) throw new Refused("That company does not exist.", "not-found");
      if (company.state === "suspended" || company.state === "removed") {
        throw new Refused("That company is not accepting members.", "company-inactive");
      }

      // SPEC §People · join requests: 30-day cooldown before asking again after a decline
      const declined = await tx
        .selectFrom("join_requests")
        .select(["decided_at"])
        .where("company_id", "=", input.companyId)
        .where("person_id", "=", actor.personId)
        .where("state", "=", "declined")
        .orderBy("decided_at", "desc")
        .executeTakeFirst();
      if (declined?.decided_at) {
        const cooldownMs = 30 * 24 * 60 * 60 * 1000;
        const elapsed = Date.now() - new Date(declined.decided_at).getTime();
        if (elapsed < cooldownMs) {
          const daysLeft = Math.ceil((cooldownMs - elapsed) / (24 * 60 * 60 * 1000));
          throw new Refused(`That company declined your request recently. You can ask again in ${daysLeft} days.`, "too-soon");
        }
      }

      const existingMember = await tx
        .selectFrom("memberships")
        .select("id")
        .where("company_id", "=", input.companyId)
        .where("person_id", "=", actor.personId)
        .where("removed_at", "is", null)
        .executeTakeFirst();
      if (existingMember) throw new Refused(`You are already on ${company.name}.`, "already-member");

      const pending = await tx
        .selectFrom("join_requests")
        .select("id")
        .where("company_id", "=", input.companyId)
        .where("person_id", "=", actor.personId)
        .where("state", "=", "pending")
        .executeTakeFirst();
      if (pending) throw new Refused(`You already asked to join ${company.name}. Waiting for their response.`, "already-requested");

      const requestId = uuidv7();
      await tx
        .insertInto("join_requests")
        .values({
          id: requestId,
          person_id: actor.personId,
          company_id: input.companyId,
          company_name: company.name,
          role: "viewer",
          state: "pending",
        })
        .onConflict((oc) =>
          oc.columns(["person_id", "company_id"]).doUpdateSet({
            state: "pending",
            role: "viewer",
            decided_at: null,
            decided_by: null,
            updated_at: new Date(),
          }),
        )
        .execute();

      // SPEC §People · join requests: notify company owners and requester
      const owners = await tx
        .selectFrom("memberships")
        .select("person_id")
        .where("company_id", "=", input.companyId)
        .where("role", "=", "owner")
        .where("removed_at", "is", null)
        .execute();
      for (const owner of owners) {
        await notify(tx, {
          personId: owner.person_id,
          companyId: input.companyId,
          category: "security",
          kind: "join_request.created",
          title: `${actor.personName ?? "Somebody"} asked to join ${company.name}`,
          body: "Review their join request and decide whether to accept them.",
          href: "/settings#team",
        });
      }

      await notify(tx, {
        personId: actor.personId,
        companyId: input.companyId,
        category: "security",
        kind: "join_request.sent",
        title: `Request sent to ${company.name}`,
        body: `You asked to join ${company.name}.`,
        href: "/start?step=find",
      });

      await emit({
        name: "join_request.created",
        subjectType: "company",
        subjectId: input.companyId,
        data: { personId: actor.personId, requestId },
      });

      return did<RequestJoinShows>(`Request sent to ${company.name}.`, { href: "/start?step=find", shows: { requestId, companyName: company.name } });
    }

    const companyName = input.companyName?.trim();
    if (!companyName) {
      throw new Refused("Say the company's name or pick a company from the list.", "company-name");
    }

    const pending = await tx
      .selectFrom("join_requests")
      .select("id")
      .where("person_id", "=", actor.personId)
      .where("company_name", "=", companyName)
      .where("state", "=", "pending")
      .executeTakeFirst();
    if (pending) throw new Refused(`You already asked to join ${companyName}. Waiting for their response.`, "already-requested");

    const requestId = uuidv7();
    await tx
      .insertInto("join_requests")
      .values({
        id: requestId,
        person_id: actor.personId,
        company_id: null,
        company_name: companyName,
        company_website: input.companyWebsite?.trim() || null,
        role: "viewer",
        state: "pending",
      })
      .execute();

    return did<RequestJoinShows>(`Request sent. You're on Pantara as yourself until ${companyName} answers.`, {
      href: "/start?step=find",
      shows: { requestId, companyName },
    });
  },
});

export const decideJoinRequest = defineAct({
  name: "companies.decideJoinRequest",
  input: DecideJoinRequestInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.manage_members", null);

    const companyId = actor.companyId!;
    const req = await tx
      .selectFrom("join_requests")
      .selectAll()
      .where("id", "=", input.requestId)
      .where("company_id", "=", companyId)
      .forUpdate()
      .executeTakeFirst();
    if (!req || req.state !== "pending") {
      throw new Refused("That request is no longer waiting for a decision.", "bad-request");
    }

    const now = new Date();
    if (input.decision === "accept") {
      await tx
        .updateTable("join_requests")
        .set({
          state: "accepted",
          role: input.role,
          decided_by: actor.personId,
          decided_at: now,
          updated_at: now,
        })
        .where("id", "=", req.id)
        .execute();

      // Ensure membership is created or restored
      const existing = await tx
        .selectFrom("memberships")
        .select("id")
        .where("company_id", "=", companyId)
        .where("person_id", "=", req.person_id)
        .executeTakeFirst();

      if (existing) {
        await tx
          .updateTable("memberships")
          .set({ role: input.role, removed_at: null })
          .where("id", "=", existing.id)
          .execute();
      } else {
        await tx
          .insertInto("memberships")
          .values({
            id: uuidv7(),
            person_id: req.person_id,
            company_id: companyId,
            role: input.role,
            created_by: actor.personId,
          })
          .execute();
      }

      await emit({
        name: "join_request.accepted",
        subjectType: "company",
        subjectId: companyId,
        data: { personId: req.person_id, role: input.role },
      });

      // SPEC §People · join requests: notify requester on decision
      await notify(tx, {
        personId: req.person_id,
        companyId,
        category: "security",
        kind: "join_request.accepted",
        title: "Your request to join was accepted",
        body: `You are now a ${input.role}.`,
        href: "/settings#team",
      });

      return did(`Accepted as ${input.role}.`, { href: "/inbox/requests" });
    }

    await tx
      .updateTable("join_requests")
      .set({
        state: "declined",
        decided_by: actor.personId,
        decided_at: now,
        updated_at: now,
      })
      .where("id", "=", req.id)
      .execute();

    // SPEC §People · join requests: notify requester on decision
    await notify(tx, {
      personId: req.person_id,
      companyId,
      category: "security",
      kind: "join_request.declined",
      title: "Your request to join was declined",
      body: "The company declined your request to join.",
      href: "/start?step=find",
    });

    await emit({
      name: "join_request.declined",
      subjectType: "company",
      subjectId: companyId,
      data: { personId: req.person_id },
    });

    return did("Request declined.", { href: "/inbox/requests" });
  },
});

export const withdrawJoinRequest = defineAct({
  name: "companies.withdrawJoinRequest",
  input: WithdrawJoinRequestInput,
  requires: "session",
  async run({ input, actor, tx }) {
    may(actor, "person.self", null);

    const req = await tx
      .selectFrom("join_requests")
      .selectAll()
      .where("id", "=", input.requestId)
      .where("person_id", "=", actor.personId)
      .forUpdate()
      .executeTakeFirst();
    if (!req || req.state !== "pending") {
      throw new Refused("That request is not pending.", "bad-request");
    }

    await tx
      .updateTable("join_requests")
      .set({ state: "withdrawn", updated_at: new Date() })
      .where("id", "=", req.id)
      .execute();

    return did("Request withdrawn.", { href: "/start?step=find" });
  },
});
