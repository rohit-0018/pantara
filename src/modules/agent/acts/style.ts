// agent.setStyle: how the Studio writes to this person (client feedback 2026-11-29): plain, every term explained (the default, design/34), or
// operator, dense and exact for someone who knows the field. The person's own; read on every turn.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";

export const STYLES = ["plain", "operator"] as const;
export type Style = (typeof STYLES)[number];

export const setStyle = defineAct({
  name: "agent.setStyle",
  input: z.object({ style: z.enum(STYLES) }),
  requires: "session",
  async run({ input, actor, tx }) {
    may(actor, "person.self", null);
    await tx.updateTable("persons").set({ studio_style: input.style }).where("id", "=", actor.personId).execute();
    return did(input.style === "operator" ? "The Studio answers you densely and exactly now, without explaining the basics." : "The Studio answers you plainly now, explaining any term the first time.", {});
  },
});
