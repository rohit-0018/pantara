import { describe, it, expect } from "vitest";
import { stepsOf, stepWord, directDeps } from "../steps";

const j = (id: string, state: string, derived: string, price = 1000n, upfrontPct = 0) => ({ id, code: id.toUpperCase(), state, derived, price, currency: "GBP", upfrontPct });

describe("a project's steps", () => {
  it("groups jobs by how deep they sit, counts what each frees, and reads the head's figures from the rows", () => {
    // @spec §Projects · 2, 5 (see which jobs are blocked)
    const jobs = [j("a", "confirmed", "done"), j("b", "accepted", "running", 2000n, 25), j("c", "open", "open"), j("d", "open", "blocked"), j("e", "withdrawn", "running")];
    const deps = [{ job_id: "b", depends_on_job_id: "a" }, { job_id: "d", depends_on_job_id: "b" }, { job_id: "d", depends_on_job_id: "c" }, { job_id: "x", depends_on_job_id: "a" }];
    const s = stepsOf(jobs, deps);
    expect(s.steps.map((st) => st.map((r) => r.id))).toEqual([["a", "c", "e"], ["b"], ["d"]]);
    expect(s.deep).toBe(3);
    expect(Object.fromEntries(s.rows.map((r) => [r.id, r.frees]))).toEqual({ a: 1, b: 1, c: 1, d: 0, e: 0 }); // a dependency on a job not shown frees nothing here
    expect(s.figures).toEqual({ ready: 1, waiting: 1, held: 1, closed: 1, stopped: 1, total: 5 });
    expect(s.upfront).toEqual({ GBP: 500n });
  });

  it("says what each step is waiting on, and nothing for a closed one", () => {
    expect(stepWord([{ state: "paid", derived: "done" }], 0)).toBe("");
    expect(stepWord([{ state: "open", derived: "open" }], 0)).toBe("Nothing comes before this. It can be taken today.");
    expect(stepWord([{ state: "accepted", derived: "running" }], 1)).toBe("Somebody is on these already.");
    expect(stepWord([{ state: "open", derived: "blocked" }], 2)).toBe("Waiting on something in step 2.");
  });

  it("a project with no jobs has no steps", () => {
    expect(stepsOf([], [])).toMatchObject({ steps: [], deep: 0, figures: { total: 0 } });
  });

  it("drops redundant transitive dependencies in a chain and keeps every edge in a fan", () => {
    // chain: a -> b -> c with redundant a -> c
    const chain = [
      { job_id: "b", depends_on_job_id: "a" },
      { job_id: "c", depends_on_job_id: "b" },
      { job_id: "c", depends_on_job_id: "a" },
    ];
    expect(directDeps(chain)).toEqual([
      { job_id: "b", depends_on_job_id: "a" },
      { job_id: "c", depends_on_job_id: "b" },
    ]);

    // fan-out: a -> b, a -> c (neither waits on the other)
    const fanOut = [
      { job_id: "b", depends_on_job_id: "a" },
      { job_id: "c", depends_on_job_id: "a" },
    ];
    expect(directDeps(fanOut)).toEqual(fanOut);

    // fan-in: a -> c, b -> c (c waits on both independent roots)
    const fanIn = [
      { job_id: "c", depends_on_job_id: "a" },
      { job_id: "c", depends_on_job_id: "b" },
    ];
    expect(directDeps(fanIn)).toEqual(fanIn);
  });
});
