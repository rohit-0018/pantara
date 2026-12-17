"use client";
// Make a key for another AI tool (Checklist Part 5 item 75): its name and whether work it sends may go on the Market at once. The key is
// shown here once, after it is made, and never again.
import { useState } from "react";
import { ActForm, type FormAction } from "@/ui/ActForm";

export function NewKey({ action }: { action: FormAction }) {
  const [made, setMade] = useState<{ token: string; name: string } | null>(null);
  return (
    <div className="grid gap-3">
      <ActForm action={action} submit="Make a key" follow={false} className="grid gap-2" onDone={(o) => { if (o.ok && o.shows) setMade({ token: (o.shows as { token: string }).token, name: "" }); }}>
        <label className="grid gap-1 text-[13px]"><span className="font-semibold">What tool is it for</span><input name="name" required maxLength={80} placeholder="Claude, ChatGPT, our own assistant" className="rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px]" /></label>
        <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" name="mayPost" className="mt-1" /><span>Let it post work to the Market at once. Off, work it sends waits as a draft for you to post.</span></label>
      </ActForm>
      {made && (
        <div role="status" className="grid gap-1 rounded-[12px] border border-line bg-sunk p-3">
          <span className="text-[12.5px] font-semibold">Your key. Copy it now: it is not shown again.</span>
          <code className="text-[12.5px] [overflow-wrap:anywhere] select-all">{made.token}</code>
        </div>
      )}
    </div>
  );
}
