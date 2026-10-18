// Double-submit protection wired end to end: ActForm sends an op id, every server action hands it on, the act replays (review 24 L-18).
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { defineAct, did, GUEST } from "@/core/act";
import { opFrom } from "@/core/op";
import { OP_FIELD } from "@/core/op-field";

const actor = (n: string) => ({ ...GUEST, personId: `00000000-0000-7000-8000-${n.padStart(12, "0")}`, sessionId: "s", verified: true });

describe("op ids", () => {
  it("every form server action hands the form's op id on, and ActForm puts one in every submit", () => {
    const dir = join(process.cwd(), "src", "app", "_actions");
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
      for (const m of readFileSync(join(dir, f), "utf8").matchAll(/export async function (\w+)\(_: Outcome \| null, (\w+): FormData\): Promise<Outcome> \{([^\n]*)/g)) {
        expect(m[3]!.trimStart().startsWith(`opFrom(${m[2]});`), `${f}: ${m[1]} does not start with opFrom(${m[2]})`).toBe(true);
      }
    }
    expect(readFileSync(join(process.cwd(), "src", "ui", "ActForm.tsx"), "utf8")).toMatch(/data\.set\(OP_FIELD, op\.current\)/);
  });

  it("a form sent twice runs its act once and the second gets the first one's outcome; a second act in the same call runs as itself", async () => {
    let runs = 0;
    const act = defineAct({
      name: "test.formOnce", input: z.object({}), requires: "session",
      async run({ emit, actor: a }) { runs++; await emit({ name: "test.ran", subjectType: "person", subjectId: a.personId }); return did(`ran ${runs}`); },
    });
    const who = actor("1801");
    const form = new FormData(); form.set(OP_FIELD, crypto.randomUUID());
    const send = async () => { opFrom(form); const first = await act({}, { actor: who }); const second = await act({}, { actor: who }); return [first, second]; };
    const [a1, a2] = await send();
    const [b1] = await send();
    expect(a1).toMatchObject({ ok: true, says: "ran 1" });
    expect(a2).toMatchObject({ ok: true, says: "ran 2" }); // the op belongs to the first act only
    expect(b1).toEqual(a1); // the resubmit is the replay
    expect(runs).toBe(3); // the first act ran once in all; the second act ran in both sends
  });

  it("the same op at the same moment: one runs, the other gets its outcome instead of a fault", async () => {
    let runs = 0;
    const act = defineAct({
      name: "test.raceOnce", input: z.object({}), requires: "session",
      async run({ emit, actor: a }) { runs++; await emit({ name: "test.ran", subjectType: "person", subjectId: a.personId }); await new Promise((r) => setTimeout(r, 150)); return did("raced"); },
    });
    const who = actor("1802"); const op = crypto.randomUUID();
    const [x, y] = await Promise.all([act({}, { actor: who, opId: op }), act({}, { actor: who, opId: op })]);
    expect(x).toMatchObject({ ok: true, says: "raced" });
    expect(y).toMatchObject({ ok: true, says: "raced" });
    expect(runs).toBe(2); // both started; only one committed
  });

  it("what is shown once is never kept in the log for a replay", async () => {
    const act = defineAct({
      name: "test.secretOnce", input: z.object({}), requires: "session",
      async run({ emit, actor: a }) { await emit({ name: "test.ran", subjectType: "person", subjectId: a.personId }); return did("codes", { shows: { recoveryCodes: ["aaaaa-bbbbb"], id: "x" } }); },
    });
    const who = actor("1803"); const op = crypto.randomUUID();
    expect(await act({}, { actor: who, opId: op })).toMatchObject({ shows: { recoveryCodes: ["aaaaa-bbbbb"] } });
    expect(await act({}, { actor: who, opId: op })).toEqual({ ok: true, says: "codes", shows: { id: "x" } });
  });
});
