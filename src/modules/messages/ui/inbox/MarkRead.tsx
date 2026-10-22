"use client";
// Reading is an act, not a side effect of loading (SPEC §Messages · U3): the thread is marked read once it is on the reader's screen,
// by the read act, and the page refreshes so the unread counts beside it agree. A prefetch or a crawler that loads the page reads nothing.
// On the Inbox's own page the newest thread opens beside the list unasked, so there it counts as read only after it has stayed in
// view for a moment (`watch` + `after`), the way a mail client's reading pane does; a thread opened on purpose is read at once.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { markReadAction } from "@/app/_actions/messages";

export function MarkRead({ conversationId, unread, watch, after = 0 }: { conversationId: string; unread: number; /** the element that must be on screen */ watch?: string; /** ms in view before it counts */ after?: number }) {
  const router = useRouter();
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mark = () => void markReadAction(conversationId).then((o) => { if (live && o.ok && unread > 0) router.refresh(); }).catch(() => {}); // an unread mark left standing is harmless
    const el = watch ? document.getElementById(watch) : null;
    if (!el || typeof IntersectionObserver === "undefined") { timer = setTimeout(mark, after); return () => { live = false; clearTimeout(timer); }; }
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer);
      if (e?.isIntersecting) timer = setTimeout(() => { io.disconnect(); mark(); }, after);
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { live = false; clearTimeout(timer); io.disconnect(); };
  }, [conversationId, unread, router, watch, after]);
  return null;
}
