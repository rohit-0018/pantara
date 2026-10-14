/** splitText — wraps each word in a span and groups words into line divs by measured offsetTop. */
export function splitText(el, opts = {}) {
  const wordClass = opts.wordClass ?? "split-word";
  const lineClass = opts.lineClass ?? "split-line";
  const charClass = opts.charClass ?? "split-char";
  const text = el.textContent ?? "";
  el.textContent = "";
  const words = [];
  const chars = [];
  const parts = text.split(/(\s+)/);
  for (const part of parts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(" ")); continue; }
    const w = document.createElement("span");
    w.className = wordClass;
    w.style.display = "inline-block";
    w.style.whiteSpace = "nowrap";
    if (opts.splitChars) {
      for (const ch of part) {
        const c = document.createElement("span");
        c.className = charClass; c.textContent = ch; c.style.display = "inline-block";
        w.appendChild(c); chars.push(c);
      }
    } else { w.textContent = part; }
    el.appendChild(w); words.push(w);
  }
  // group into lines by offsetTop
  const groups = [];
  let cur = null, top = null;
  for (const w of words) {
    const t = w.offsetTop;
    if (top === null || Math.abs(t - top) > 1) { cur = []; groups.push(cur); top = t; }
    cur.push(w);
  }
  const lines = [];
  for (const g of groups) {
    const line = document.createElement("span");
    line.className = lineClass;
    line.style.display = "block";
    el.insertBefore(line, g[0]);
    g.forEach((w, i) => { if (i) line.appendChild(document.createTextNode(" ")); line.appendChild(w); });
    lines.push(line);
  }
  // strip stray whitespace text nodes left at top level
  for (const n of Array.from(el.childNodes)) if (n.nodeType === 3) el.removeChild(n);
  return { words, lines, chars };
}
