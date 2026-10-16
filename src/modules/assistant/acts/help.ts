// assistant.help — a question about a screen or a task, for anybody signed in, company or not (an operator, a member between
// companies). It answers from the screen guide only: no model, no record, no credits, no thread. Questions about a record still
// go through assistant.ask, which needs a company. (QA 2026-10-16: an operator opened /assistant and found nowhere to ask.)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { guideFor, guideByName, guideByTask, sayGuide } from "../guide";

export const HelpInput = z.object({ question: z.string().trim().min(3, "Ask in a few words.").max(500), screen: z.string().trim().regex(/^\/[A-Za-z0-9\/\-_.?=&%]*$/).max(300).optional().nullable() });

/** Pure: the guide's answer to a question, or null. Exported for tests. */
export function helpAnswer(question: string, screen?: string | null): { text: string; href: string; name: string } | null {
  const here = screen ? guideFor(screen) : null;
  const generic = /\b(what|how|where|why)\b.*\b(here|this (page|screen)|do i|can i|words?|mean)\b|^\s*(help|\?)\s*$/i.test(question);
  if (here && generic) return { text: sayGuide(here), href: screen!.split("?")[0]!, name: here.name };
  const task = guideByTask(question);
  if (task) return { text: `${task.line}: on ${task.g.name}. ${task.g.what}`, href: task.g.path, name: task.g.name };
  const named = guideByName(question);
  if (named) return { text: sayGuide(named), href: named.path, name: named.name };
  if (here) return { text: sayGuide(here), href: screen!.split("?")[0]!, name: here.name };
  return null;
}

export const askHelp = defineAct({
  name: "assistant.help",
  input: HelpInput,
  requires: "session",
  rate: { gate: "assistant.ask", subject: (_, a) => a.personId },
  async run({ input, actor }) {
    may(actor, "person.self", null);
    const a = helpAnswer(input.question, input.screen);
    if (!a) throw new Refused("No screen answers to that. Name a page (the market, money, the studio) or a task (post a job, fund a hold). Questions about a company's record need a company to act as.", "no-screen");
    return did(a.text, { shows: { href: a.href, name: a.name } });
  },
});
