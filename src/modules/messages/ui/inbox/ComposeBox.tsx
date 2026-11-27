"use client";
// The composer's text box, as a messenger's: Enter sends and Shift+Enter starts a new line. On a touch screen the return key writes a
// new line, and the Send button sends. The box grows with what is written (field-sizing) up to its cap, then scrolls.
export function ComposeBox(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea {...p} onKeyDown={(e) => {
      if (e.key !== "Enter" || e.shiftKey || e.altKey || e.nativeEvent.isComposing) return;
      if (window.matchMedia?.("(pointer: coarse)").matches) return;
      const f = e.currentTarget.form; if (!f) return;
      e.preventDefault();
      const file = f.querySelector<HTMLInputElement>('input[type="file"]')?.files?.length;
      if (e.currentTarget.value.trim() || file) f.requestSubmit();
    }} />
  );
}
