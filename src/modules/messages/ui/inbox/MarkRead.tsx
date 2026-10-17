"use client";
// Reading is an act, not a side effect of loading (SPEC §Messages · U3): the thread is marked read once it is on the reader's screen,
// by the read act, and the page refreshes so the unread counts beside it agree. A prefetch or a crawler that loads the page reads nothing.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { markReadAction } from "@/app/_actions/messages";

export function MarkRead({ conversationId, unread }: { conversationId: string; unread: number }) {
  const router = useRouter();
  useEffect(() => {
    let live = true;
    void markReadAction(conversationId).then((o) => { if (live && o.ok && unread > 0) router.refresh(); }).catch(() => {}); // an unread mark left standing is harmless
    return () => { live = false; };
  }, [conversationId, unread, router]);
  return null;
}
