"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { optIn, optOut } from "@/modules/race/acts/opt";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
export async function optInAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return optIn({}); }
export async function optOutAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return optOut({}); }
