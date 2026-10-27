// An earned face on a company's name (legacy MemberName, earnedFace): `write` inks the name on paper, `lit` on a dark room, `ink` fills the mark.
export const FACE_TONE: Record<string, { ink: string; write: string; lit: string }> = {
  Iron: { ink: "var(--color-iron)", write: "var(--color-iron-deep)", lit: "var(--color-iron-lit)" },
  Verdigris: { ink: "var(--color-verdigris)", write: "var(--color-verdigris-deep)", lit: "var(--color-verdigris-lit)" },
  Gold: { ink: "var(--color-gold)", write: "var(--color-gold-deep)", lit: "var(--color-gold-lit)" },
};

export const faceInk = (face: string | null | undefined, onDark = false) => (face && FACE_TONE[face] ? FACE_TONE[face][onDark ? "lit" : "write"] : undefined);

/** The face's mark beside a name, named for a screen reader: colour is never the only thing that says it. */
export function FaceMark({ face, size = 10 }: { face: string | null | undefined; size?: number }) {
  const t = face ? FACE_TONE[face] : undefined;
  if (!t) return null;
  return <span role="img" aria-label={`${face} face`} title={`${face} face, earned on the Race`} className="inline-block shrink-0 rounded-[3px] align-middle ml-1.5" style={{ width: size, height: size, background: t.ink }} />;
}

/** A company's name in its face's ink, with the face's mark after it; a company with no face reads as it always did. */
export function Faced({ face, onDark, size, children }: { face: string | null | undefined; onDark?: boolean; size?: number; children: React.ReactNode }) {
  if (!face || !FACE_TONE[face]) return <>{children}</>;
  return <><span style={{ color: faceInk(face, onDark) }}>{children}</span><FaceMark face={face} size={size} /></>;
}
