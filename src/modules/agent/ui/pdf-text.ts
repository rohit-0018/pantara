"use client";
// The text of a large PDF, pulled out in the browser (user 2026-11-29: "chunking can be done in frontend?"): a PDF past what the model
// takes as a file (4.5 MB here; 100 pages for Claude) goes as its text instead, each page marked "[Page n]" so its parts keep their pages
// (core/doc-parts). pdf.js loads only when such a file is picked, and works in its own worker so the page never stalls.

/** Pages a PDF says it has, read from its bytes without parsing it; a guess that errs low for compressed page trees. */
export function pageGuess(bytes: Uint8Array): number {
  const s = new TextDecoder("latin1").decode(bytes);
  return (s.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
}

/** Whether a PDF goes as its text: too large to send as a file, or too many pages for the model to read as one. */
export const asText = (bytes: number, pages: number, limit: number) => bytes > limit || pages > 90;

export async function pdfText(file: File, onPage?: (done: number, of: number) => void): Promise<{ text: string; pages: number; empty: number }> {
  const pdfjs = await import("pdfjs-dist");
  const worker = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  pdfjs.GlobalWorkerOptions.workerPort = worker;
  try {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const out: string[] = []; let empty = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let line = "", text = "";
      for (const it of content.items as { str?: string; hasEOL?: boolean }[]) {
        if (typeof it.str !== "string") continue;
        line += it.str;
        if (it.hasEOL) { text += `${line.trimEnd()}\n`; line = ""; } else if (it.str && !line.endsWith(" ")) line += " ";
      }
      text = (text + line).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      if (!text) empty++;
      out.push(`[Page ${i}]\n${text}`);
      page.cleanup();
      onPage?.(i, doc.numPages);
    }
    const pages = doc.numPages;
    await doc.cleanup().catch(() => {});
    return { text: out.join("\n\n"), pages, empty };
  } finally { worker.terminate(); }
}
