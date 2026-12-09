"use client";
// Add a contact and Import contacts (design/42 C1, C2), each in a native dialog (focus kept inside, Escape closes, focus returns). Opened by
// their buttons, or by ?add=1 / ?import=1 from Today. An import reads the file in the browser and sends its text; nothing is uploaded.
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActForm } from "@/ui/ActForm";
import { addContactAction, importAction } from "@/app/_actions/crm";
import { CHANNEL_NAME } from "../schema";

const HANDLES = [
  { ch: "email", ph: "ada@company.com", type: "email" }, { ch: "phone", ph: "+44 7700 900123", type: "tel" }, { ch: "linkedin", ph: "linkedin.com/in/ada" },
  { ch: "x", ph: "@ada" }, { ch: "telegram", ph: "@ada" }, { ch: "whatsapp", ph: "+44 7700 900123", type: "tel" }, { ch: "instagram", ph: "@ada" }, { ch: "substack", ph: "ada.substack.com" },
] as const;

function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const hid = useId();
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className="crm-dialog" onClose={onClose} aria-labelledby={hid} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="grid gap-4 p-5 md:p-6 overflow-y-auto max-h-[calc(100dvh-32px)]">
        <div className="flex items-center justify-between gap-3">
          <h2 id={hid} className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-none">{title}</h2>
          <button type="button" onClick={onClose} className="grid place-items-center size-10 rounded-full hover:bg-sunk text-ink-2" aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function AddImport({ start }: { start: "add" | "import" | null }) {
  const [open, setOpen] = useState<"add" | "import" | null>(start);
  const [text, setText] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const router = useRouter();
  const close = () => { setOpen(null); if (start) router.replace("/contacts/all", { scroll: false }); };
  const read = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 400_000) { setFile("That file is over 400 KB: split it, or paste the part you need."); return; }
    setText(await f.text()); setFile(`${f.name} read: ${Math.round(f.size / 1024)} KB`);
  };
  return (
    <>
      <button type="button" className="crm-btn crm-btn-brand" onClick={() => setOpen("add")}>Add a contact</button>
      <button type="button" className="crm-btn crm-btn-line" onClick={() => setOpen("import")}>Import</button>
      <Dialog open={open === "add"} onClose={close} title="Add a contact">
        <ActForm action={addContactAction} submit="Add them" onDone={(o) => { if (o.ok) { setOpen(null); if (o.href) router.push(o.href); } }}>
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="crm-field sm:col-span-2">Name<input name="name" className="crm-input" required maxLength={120} autoComplete="off" /></label>
              <label className="crm-field">Role or headline<input name="headline" className="crm-input" maxLength={200} placeholder="Founder" /></label>
              <label className="crm-field">Company<input name="org" className="crm-input" maxLength={120} /></label>
            </div>
            <fieldset className="grid gap-2"><legend className="text-[13px] font-semibold text-ink-2 pb-1">Where you reach them</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {HANDLES.map((h) => <label key={h.ch} className="crm-field">{CHANNEL_NAME[h.ch]}<input name={`h_${h.ch}`} className="crm-input" maxLength={200} placeholder={h.ph} type={"type" in h ? h.type : "text"} autoComplete="off" /></label>)}
              </div>
            </fieldset>
            <fieldset className="flex gap-2 flex-wrap"><legend className="text-[13px] font-semibold text-ink-2 pb-2">Your marks, for you alone</legend>
              {(["priority", "close", "favourite"] as const).map((m) => (
                <label key={m} className="crm-mark has-[:checked]:bg-brand has-[:checked]:text-[#1b1420] has-[:checked]:shadow-none"><input type="checkbox" name={`m_${m}`} className="sr-only" />{m === "close" ? "Close friend" : m[0]!.toUpperCase() + m.slice(1)}</label>
              ))}
            </fieldset>
            <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="private" className="size-4 accent-[var(--color-brand)]" />Keep private: only you see them, not your team</label>
          </div>
        </ActForm>
      </Dialog>
      <Dialog open={open === "import"} onClose={close} title="Import contacts">
        <p className="text-[14px] text-ink-2 leading-[1.5] max-w-[60ch]">LinkedIn&apos;s Connections.csv (Settings, Data privacy, Get a copy of your data), a contacts CSV from Google or Outlook, a phone&apos;s .vcf (your WhatsApp and Telegram numbers live there), or one person a line. Anyone you already have joins their contact; nobody is added twice.</p>
        <ActForm action={importAction} submit="Import them" busy="Reading" onDone={(o) => { if (o.ok) { setText(""); setFile(null); } }}>
          <div className="grid gap-3">
            <label className="crm-field">A file<input type="file" accept=".csv,.vcf,.txt,text/csv,text/vcard,text/plain" className="text-[14px]" onChange={(e) => void read(e.target.files?.[0])} /></label>
            {file && <p className="text-[13px] text-ink-2" aria-live="polite">{file}</p>}
            <label className="crm-field">Or paste<textarea name="text" className="crm-input font-mono text-[12.5px]" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Ada Lovelace <ada@engine.org>\nCharles Babbage, charles@engine.org, +44 7700 900999"} required /></label>
            <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="private" className="size-4 accent-[var(--color-brand)]" />Keep them private, yours alone</label>
          </div>
        </ActForm>
      </Dialog>
    </>
  );
}
