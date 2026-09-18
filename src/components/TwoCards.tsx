"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./icons";

/* MOTION SOURCE · one card replacing another.
   AnimatePresence in `mode="wait"`, so the outgoing card finishes leaving
   before the incoming one starts: Motion's exit-animation pattern,
   motion://examples/react/exit-animation (MotionScore S), with the wait mode
   from the AnimatePresence documentation. Under reduced motion `initial` is
   false and the swap is instant. */

/* L1 · TWO CARDS, BOTH FREE.
   The GENERAL PROFILE is how you present yourself for work; the LIFE PROFILE is
   the rest of you. Both are yours to write and neither costs anything — a
   person's own description of themselves is not a feature to sell. What is paid
   is the PLACE those cards are used in, not the cards.

   Neither one touches standing. Everything here is declared, and the surface
   says so on both halves rather than once at the top. */

const KEY = "pantara.cards.v1";

export type CardFields = {
  general: { headline: string; about: string; open: string };
  life: { line: string; hobbies: string; causes: string; place: string };
};

function read(handle: string): Partial<CardFields> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(KEY) || "{}")[handle] ?? {}; } catch { return {}; }
}
function write(handle: string, v: Partial<CardFields>) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "{}");
    all[handle] = v;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* private window */ }
}

export function TwoCards({
  handle, mine, seed,
}: { handle: string; mine: boolean; seed: CardFields }) {
  const reduced = useReducedMotion();
  const [v, setV] = React.useState<CardFields>(seed);
  const [editing, setEditing] = React.useState<null | "general" | "life">(null);

  React.useEffect(() => {
    const saved = read(handle);
    if (saved.general || saved.life) setV((cur) => ({ general: { ...cur.general, ...saved.general }, life: { ...cur.life, ...saved.life } }));
  }, [handle]);

  const save = (next: CardFields) => { setV(next); write(handle, next); setEditing(null); };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 16 }}>
      <Card
        kind="general"
        title="General profile"
        note="How you present yourself for work."
        hue="var(--color-d-pr)"
        mine={mine}
        editing={editing === "general"}
        onEdit={() => setEditing("general")}
        onCancel={() => setEditing(null)}
        fields={[
          { k: "headline", label: "One line", value: v.general.headline, rows: 1 },
          { k: "about", label: "About", value: v.general.about, rows: 4 },
          { k: "open", label: "Open to", value: v.general.open, rows: 2 },
        ]}
        onSave={(patch) => save({ ...v, general: { ...v.general, ...patch } as CardFields["general"] })}
      />
      <Card
        kind="life"
        title="Life profile"
        note="The rest of you. None of it touches standing."
        hue="var(--color-d-ds)"
        mine={mine}
        editing={editing === "life"}
        onEdit={() => setEditing("life")}
        onCancel={() => setEditing(null)}
        fields={[
          { k: "line", label: "In your words", value: v.life.line, rows: 2 },
          { k: "hobbies", label: "Outside work", value: v.life.hobbies, rows: 2 },
          { k: "causes", label: "What you care about", value: v.life.causes, rows: 2 },
          { k: "place", label: "Where you are", value: v.life.place, rows: 1 },
        ]}
        onSave={(patch) => save({ ...v, life: { ...v.life, ...patch } as CardFields["life"] })}
      />
    </div>
  );
}

function Card({
  kind, title, note, hue, mine, editing, fields, onEdit, onCancel, onSave,
}: {
  kind: string; title: string; note: string; hue: string; mine: boolean; editing: boolean;
  fields: { k: string; label: string; value: string; rows: number }[];
  onEdit: () => void; onCancel: () => void; onSave: (patch: Record<string, string>) => void;
}) {
  const reduced = useReducedMotion();
  const [draft, setDraft] = React.useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.k, f.value])),
  );
  React.useEffect(() => {
    if (editing) setDraft(Object.fromEntries(fields.map((f) => [f.k, f.value])));
  }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{
      background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 20,
      display: "grid", gap: 15, alignContent: "start",
      outline: editing ? `2px solid ${hue}` : "none", outlineOffset: -2,
      transition: "outline-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: "var(--r-xs)", background: hue, color: "#fff", display: "grid", placeItems: "center" }}>
              <Icon name={kind === "general" ? "record" : "life"} size={12} />
            </span>
            <span style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: "-0.022em" }}>{title}</span>
          </span>
          <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>{note}</span>
        </span>
        <span style={{ display: "flex", gap: 7, alignItems: "center", flex: "0 0 auto" }}>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: "var(--r-xs)",
            background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
          }}>FREE</span>
          {mine && !editing && (
            <button type="button" onClick={onEdit}
              style={{ height: 34, padding: "0 14px", borderRadius: 10, fontSize: 12.5, fontWeight: 650, background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
              Edit
            </button>
          )}
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.form key="edit"
            initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onSubmit={(e) => { e.preventDefault(); onSave(draft); }}
            style={{ display: "grid", gap: 12 }}>
            {fields.map((f) => (
              <label key={f.k} style={{ display: "grid", gap: 5 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>{f.label}</span>
                <textarea rows={f.rows} value={draft[f.k] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [f.k]: e.target.value }))}
                  style={{ padding: "10px 12px", borderRadius: "var(--r-xs)", background: "var(--color-sunk)", fontSize: 13.5, lineHeight: 1.5, resize: "vertical" }} />
              </label>
            ))}
            <div style={{ display: "flex", gap: 8 }}>
              <button type="submit" style={{ height: 36, padding: "0 16px", borderRadius: "var(--r-xs)", background: "var(--color-ink)", color: "var(--color-paper)", fontSize: 13, fontWeight: 700 }}>Save</button>
              <button type="button" onClick={onCancel} style={{ height: 36, padding: "0 14px", borderRadius: "var(--r-xs)", background: "var(--color-sunk)", color: "var(--color-ink-2)", fontSize: 13, fontWeight: 650 }}>Cancel</button>
              <span style={{ marginLeft: "auto", alignSelf: "center", fontSize: 11.5, color: "var(--color-ink-3)" }}>Held in this browser</span>
            </div>
          </motion.form>
        ) : (
          <motion.div key="read"
            initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            style={{ display: "grid", gap: 12 }}>
            {fields.map((f) => (
              <span key={f.k} style={{ display: "grid", gap: 3 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>{f.label}</span>
                <span style={{ fontSize: 13.5, lineHeight: 1.5, color: f.value ? "var(--color-ink)" : "var(--color-ink-4)" }}>
                  {f.value || "Nothing written here yet"}
                </span>
              </span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
