"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { quoteAiWork, runAiWork, editAiWork, sizeAiChange, changeAiWork } from "@/modules/studio/acts/ai-work";

const str = (d: FormData, k: string) => { const v = d.get(k); return typeof v === "string" ? v : undefined; };

export async function quoteAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return quoteAiWork({ planId: d.get("planId"), seq: Number(d.get("seq")), redo: d.get("redo") === "1" });
}

export async function runAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return runAiWork({ quoteId: str(d, "quoteId") });
}

/** recolour arrives as "from>to" pairs, one field each. */
export async function editAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const recolour = d.getAll("recolour").filter((v): v is string => typeof v === "string").map((v) => { const [from, to] = v.split(">"); return { from, to }; });
  return editAiWork({ workId: str(d, "workId"), name: str(d, "name"), tagline: str(d, "tagline"), recolour });
}

export async function sizeAiChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return sizeAiChange({ workId: str(d, "workId"), ask: str(d, "ask") });
}

export async function changeAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return changeAiWork({ quoteId: str(d, "quoteId") });
}
