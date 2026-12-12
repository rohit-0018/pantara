"use client";
// The posts in a social-content piece, each checked before it is published (client call 2026-12-07: completion checks for posts): its
// platform, its length against the platform's limit, its hashtags, and any placeholder left in. Read from the piece's own words
// (core/engine/posts.ts); a piece with no '### Post N · Platform' heading shows nothing here. Copy takes one post exactly as written.
import { useEffect, useState } from "react";
import { Button } from "@/ui/prim";
import { postsLine, type PostCheck } from "@/core/engine/posts";

export function ReadyToPost({ posts }: { posts: PostCheck[] }) {
  const [copied, setCopied] = useState<number | null>(null);
  useEffect(() => { if (copied === null) return; const t = setTimeout(() => setCopied(null), 2000); return () => clearTimeout(t); }, [copied]);
  if (!posts.length) return null;
  const copy = (i: number, text: string) => { void navigator.clipboard?.writeText(text).then(() => setCopied(i), () => setCopied(null)); };
  const ready = posts.every((p) => !p.problems.length);
  return (
    <section aria-labelledby="posts-h" className="rounded-[20px] bg-surface p-6 grid gap-3">
      <div className="grid gap-1">
        <h2 id="posts-h" className="text-[15px] font-semibold text-ink">Ready to post</h2>
        <p className={`text-[13px] ${ready ? "text-ink-2" : "text-ink"}`}>{postsLine(posts)}</p>
      </div>
      <ul aria-label="Posts" className="grid gap-2">
        {posts.map((p, i) => {
          const ok = !p.problems.length;
          return (
            <li key={`${p.n}-${i}`} className="rounded-[14px] border border-line px-4 py-3 grid gap-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span aria-hidden className={`size-2 rounded-full shrink-0 ${ok ? "bg-verified" : "bg-disputed"}`} />
                <b className="text-[13.5px] text-ink">Post {p.n} · {p.platform}</b>
                {p.when && <span className="text-[12.5px] text-ink-2">{p.when}</span>}
                <span className="text-[12.5px] text-ink-2 tabular-nums">{p.chars.toLocaleString("en-GB")}{p.limit ? ` of ${p.limit.toLocaleString("en-GB")}` : ""} characters</span>
                <span className="sr-only">{ok ? "Ready" : "Needs a fix"}</span>
                <Button type="button" size="sm" tone="quiet" className="ml-auto" onClick={() => copy(i, p.text)}>{copied === i ? "Copied" : "Copy"}</Button>
              </div>
              {ok ? <p className="text-[12.5px] text-ink-2">Ready: within {p.platform}&apos;s limits, nothing left to fill in.</p>
                : <ul className="grid gap-0.5 text-[12.5px] text-ink list-disc pl-5">{p.problems.map((x) => <li key={x}>{x}</li>)}</ul>}
            </li>
          );
        })}
      </ul>
      <span aria-live="polite" className="sr-only">{copied !== null ? "Post copied to the clipboard" : ""}</span>
    </section>
  );
}
