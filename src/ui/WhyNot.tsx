// A control that is not for this viewer is not drawn; the reason is (GUIDELINES §6). One sentence, where the control would be, after the
// mark with its green square locked (Kirill 2026-12-08). The mark sits inline in the sentence, so any class a caller passes still lays it out.
import { BrandMark } from "./brand/BrandMark";

export function WhyNot({ why, className = "" }: { why: string; className?: string }) {
  if (!why) return null; // a second control in the same group says nothing twice
  return <p className={`text-[13px] text-ink-3 ${className}`}><span className="inline-block align-[-3px] mr-1.5"><BrandMark moment="locked" size={16} /></span>{why}</p>;
}
