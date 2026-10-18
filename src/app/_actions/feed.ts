"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { post, reply, like, unlike, quote, offer, edit, remove, follow, unfollow, report } from "@/modules/feed/acts/feed";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };

export async function postAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return post({ body: str(d, "body"), fieldId: opt(d, "fieldId") ?? null, topic: opt(d, "topic") ?? null, jobId: opt(d, "jobId") ?? null }); }
export async function replyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return reply({ parentId: str(d, "parentId"), body: str(d, "body") }); }
export async function likeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return like({ postId: str(d, "postId") }); }
export async function unlikeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unlike({ postId: str(d, "postId") }); }
export async function quoteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return quote({ quoteOfId: str(d, "quoteOfId"), body: str(d, "body") }); }
export async function offerAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return offer({ postId: str(d, "postId"), body: str(d, "body") }); }
export async function editPostAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return edit({ postId: str(d, "postId"), body: str(d, "body") }); }
export async function deletePostAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return remove({ postId: str(d, "postId") }); }
export async function followAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return follow({ topic: str(d, "topic") }); }
export async function unfollowAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unfollow({ topic: str(d, "topic") }); }
export async function reportPostAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return report({ postId: str(d, "postId"), reason: str(d, "reason") }); }
