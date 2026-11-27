// A company's mark where it has no picture: the first letters of the first two words of its name that hold a letter, else the first
// character of its handle. Never a dot and never an empty square (controller's check 2026-11-27: a name with no letters drew "·").
export function initialsFor(name: string | null | undefined, handle: string): string {
  const words = (name ?? "").trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words.length) return words.slice(0, 2).map((w) => [...w.replace(/^[^\p{L}\p{N}]+/u, "")][0]!.toUpperCase()).join("");
  return ([...handle.replace(/^[^\p{L}\p{N}]+/u, "")][0] ?? "P").toUpperCase();
}
