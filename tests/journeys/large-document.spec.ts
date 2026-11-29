// A large PDF in the Studio (user 2026-11-29: "make the large document reading good. chunking can be done in frontend"): a PDF too long to
// send as a file is read in the browser by pdf.js, each page marked, and attached as its text, with how many pages and parts it has.
import { test, expect } from "@playwright/test";
import { member, join } from "./helpers";

/** A plain PDF of `pages` pages, each with a heading and a paragraph of text, written by hand (no PDF library in the app's dependencies). */
function longPdf(pages: number): Buffer {
  const objs: string[] = [];
  const add = (body: string) => { objs.push(body); return objs.length; };
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pagesId = objs.length + 1 + pages * 2; // the page tree comes after every page and its content
  const kids: number[] = [];
  for (let i = 1; i <= pages; i++) {
    const lines = [i % 25 === 1 ? `Section ${Math.ceil(i / 25)}: operations review` : `Week ${i}`, ...Array.from({ length: 12 }, () => `Routine notes on stock levels, staffing and deliveries for week ${i}.`), ...(i === 140 ? ["The Leeds warehouse lease ends on 14 March 2028."] : [])];
    const stream = `BT /F1 10 Tf 50 800 Td 14 TL ${lines.map((l) => `(${l}) Tj T*`).join(" ")} ET`;
    const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  add(`<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${pages} >>`);
  const catalog = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let out = "%PDF-1.4\n"; const at: number[] = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, "latin1");
}

test("a 150-page PDF is read in the browser and attached as its text, in parts", async ({ page }) => {
  // @spec design/34 · large documents 2026-11-29
  const me = member("bigdoc");
  await join(page, me);
  await page.goto("/studio?new=1");
  await page.waitForLoadState("networkidle"); // hydrated: the file input's handler is attached
  await page.locator('input[type="file"][accept*=".pdf"]').first().setInputFiles({ name: "ops-review.pdf", mimeType: "application/pdf", buffer: longPdf(150) });
  const chip = page.getByRole("list", { name: "Attached files" }).getByRole("listitem").first();
  await expect(chip).toContainText("ops-review.pdf.txt", { timeout: 60_000 });
  await expect(chip).toContainText("text of 150 pages");
  await expect(chip).toContainText(/\d+ parts/);
  await expect(page.getByText(/kept, sealed, with this conversation/)).toBeVisible();
});
