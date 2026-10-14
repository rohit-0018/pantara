"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { optIn, optOut } from "@/modules/race/acts/opt";
export async function optInAction(_: Outcome | null, __: FormData): Promise<Outcome> { return optIn({}); }
export async function optOutAction(_: Outcome | null, __: FormData): Promise<Outcome> { return optOut({}); }
