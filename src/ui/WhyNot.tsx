// A control that is not for this viewer is not drawn; the reason is (GUIDELINES §6). One sentence, where the control would be.
export function WhyNot({ why, className = "" }: { why: string; className?: string }) {
  if (!why) return null; // a second control in the same group says nothing twice
  return <p className={`text-[13px] text-ink-3 ${className}`}>{why}</p>;
}
