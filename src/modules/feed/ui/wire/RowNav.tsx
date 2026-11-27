"use client";
// A post's row on the list opens its thread from anywhere on it, as X's timeline does: a click on its words or its empty space, never on
// a control inside it, and never the click that ends a text selection; a modified click opens a new tab. For a keyboard the time is the
// row's door, so this adds nothing a pointer alone could reach.
import { useRouter } from "next/navigation";

const CONTROLS = "a, button, summary, details, input, textarea, select, label, form, [data-nonav]";

export function RowNav({ href, className, style, children }: { href: string; className?: string; /** a field's colour the row wears (WirePost) */ style?: React.CSSProperties; children: React.ReactNode }) {
  const router = useRouter();
  const open = (e: React.MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest(CONTROLS)) return;
    if (window.getSelection()?.toString()) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) { window.open(href, "_blank", "noopener"); return; }
    router.push(href);
  };
  return <article className={className} style={style} onClick={open}>{children}</article>;
}
