"use client";

/* ─── MOTION UI · THE THEME ──────────────────────────────────────────────────

   SOURCE: Motion UI's `ui-theme` file, taken whole from
   motion://ui/react/hero-editorial-stagger. It is Motion's own motion
   vocabulary: five named transitions, a stagger scale, a travel scale, a
   viewport-entry default and a reduced-motion strategy. Sections resolve tokens
   BY NAME and never by literal value, which is the entire point — retuning how
   the product feels is one file.

   ⛔ TAKE THE MOVEMENT, NEVER THE IDENTITY. Nothing about colour, radius or
   type is in here and nothing about them ever will be: this file decides how
   fast and how far, and `globals.css` decides what it looks like.

   TRIMMED: Motion's own preview presets (`eased`, `edition01`) and their
   deprecated aliases. They are Motion's identities for its own gallery. Pantara
   has one feel and it is in `motion.theme.ts` at the repo root.             */

import { createGeneratorEasing, generateLinearEasing, spring } from "motion";
import { useReducedMotion } from "motion/react";
import { createContext, createElement, useContext, useMemo } from "react";
import type { ReactNode } from "react";

export type CubicBezier = readonly [number, number, number, number];

/** A named transition. One token carries both channels of a state change: the
    spring drives travel and keeps velocity across interruptions; `ease` +
    `duration` is the matched channel for fades, so both land together. */
export interface TransitionToken {
  type: "spring";
  stiffness: number;
  damping: number;
  /** Companion fade/colour duration in seconds. */
  duration: number;
  ease: CubicBezier;
}

export interface TransitionTokens {
  /** Instant feedback: toggles, tabs, hovers. */
  snap: TransitionToken;
  /** Default: menus, cards, reveals. */
  ui: TransitionToken;
  /** Large surfaces: sections, sheets, rooms. */
  gentle: TransitionToken;
  /** Celebratory: a seal landing, a figure moving. */
  lively: TransitionToken;
  /** Continuous background motion. `duration` is the cycle length. */
  ambient: TransitionToken;
  /** ⛔ ROUND 9V · A WHOLE ROUTE ARRIVING. Distinct from `ui` because it moves
      a PAGE and not a menu: more damping, because a page that overshoots reads
      as unstable, and a shorter duration, because navigation must never feel
      like waiting. V-F4 caps it at 300ms and this is 0.22. */
  page: TransitionToken;
  /** ⛔ ROUND 9V · A TAB'S SIGNATURE MOMENT. One per tab, twenty-three of them,
      and they have to feel like one product — so the physics is a token and
      only the shape is bespoke. Slower and higher-amplitude than `lively`, with
      a little overshoot and no bounce. */
  signature: TransitionToken;
}

export type TransitionName = keyof TransitionTokens;

export interface UITransition extends TransitionToken {
  opacity: { type: "tween"; duration: number; ease: "linear"; inherit: true };
}

export interface StaggerTokens { tight: number; base: number; relaxed: number }
export type StaggerName = keyof StaggerTokens;

export interface TravelTokens { hover: number; enter: number; section: number }
export type TravelName = keyof TravelTokens;

/** ⛔ ROUND 9V · V-F6 wants press and hover to be IDENTICAL on every tab, and
    a scale is unitless so it cannot live in `travel`, which is px. Two numbers
    the whole product resolves from. */
export interface ScaleTokens { hover: number; press: number }
export type ScaleName = keyof ScaleTokens;

export interface InViewTokens { amount: number; once: boolean }

/** `"calm"` kills travel and keeps fades; `"off"` animates nothing. */
export type ReducedMotionStrategy = "calm" | "off";

export interface MotionUITheme {
  transitions: TransitionTokens;
  stagger: StaggerTokens;
  travel: TravelTokens;
  scale: ScaleTokens;
  inView: InViewTokens;
  reducedMotion: ReducedMotionStrategy;
  /** ⛔ ROUND 9V · V-H5, THE KILL-SWITCH. One flag that globally minimises all
      motion without a revert — it puts the whole product into the `calm` path
      whatever the member's own preference says. Insurance against a signature
      moment turning out to be a mistake in front of somebody who matters. */
  minimal: boolean;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[] ? T[K]
    : T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export type MotionUIThemeConfig = DeepPartial<MotionUITheme>;

function transition(duration: number, stiffness: number, damping: number, ease: CubicBezier): TransitionToken {
  return { type: "spring", duration, stiffness, damping, ease };
}

const defaultOut: CubicBezier = [0.22, 1, 0.36, 1];
const defaultInOut: CubicBezier = [0.65, 0, 0.35, 1];

/** Motion's bundled default, used when no provider is mounted. */
export const defaultTheme: MotionUITheme = {
  transitions: {
    snap: transition(0.15, 1218.4696791468346, 69.81317007977319, defaultOut),
    ui: transition(0.3, 304.61741978670864, 33.16125578789226, defaultOut),
    gentle: transition(0.5, 109.6622711232151, 19.896753472735355, defaultOut),
    lively: transition(0.21, 621.668203646344, 17.453292519943293, defaultOut),
    ambient: transition(0.8, 42.8368246575059, 13.089969389957473, defaultInOut),
    page: transition(0.24, 420, 42, defaultOut),
    signature: transition(0.5, 240, 22, defaultOut),
  },
  stagger: { tight: 0.04, base: 0.08, relaxed: 0.15 },
  travel: { hover: 4, enter: 24, section: 48 },
  scale: { hover: 1.02, press: 0.97 },
  inView: { amount: 0.4, once: true },
  reducedMotion: "calm",
  minimal: false,
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) return override as T;
  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const v = override[key];
    if (v === undefined) continue;
    result[key] = deepMerge((base as Record<string, unknown>)[key], v);
  }
  return result as T;
}

/** Build a complete theme from a partial config. Any omitted subtree falls
    back to the default, so a partial config is always valid. */
export function defineTheme(config: MotionUIThemeConfig = {}): MotionUITheme {
  return structuredClone(deepMerge(defaultTheme, config));
}

export type MotionMode = "full" | ReducedMotionStrategy;

export interface ResolvedReducedMotion {
  strategy: MotionMode;
  animate: boolean;
  travel: boolean;
  opacityOnly: boolean;
}

export function resolveReducedMotion(theme: MotionUITheme, prefersReducedMotion: boolean): ResolvedReducedMotion {
  /* ⛔ V-H5 · the kill-switch is checked FIRST and it is not a preference: it
     is the product deciding, for everybody, that this is not the day. */
  if (theme.minimal) return { strategy: theme.reducedMotion, animate: theme.reducedMotion !== "off", travel: false, opacityOnly: true };
  if (!prefersReducedMotion) return { strategy: "full", animate: true, travel: true, opacityOnly: false };
  if (theme.reducedMotion === "off") return { strategy: "off", animate: false, travel: false, opacityOnly: false };
  return { strategy: "calm", animate: true, travel: false, opacityOnly: true };
}

const num = (v: number) => Number(v.toFixed(4)).toString();
const cubicBezier = (p: CubicBezier) => `cubic-bezier(${p.map(num).join(", ")})`;

/** Compile a token's spring to a CSS `linear()` string with Motion's own
    generator, so a CSS `:hover` and a JS spring share one feel exactly. */
export function transitionToLinear(token: TransitionToken): { easing: string; duration: number } {
  const easing = createGeneratorEasing({ stiffness: token.stiffness, damping: token.damping }, 100, spring);
  return { easing: generateLinearEasing(easing.ease, easing.duration * 1000), duration: easing.duration };
}

/** The theme as `--motion-ui-*` custom properties, so pure-CSS states share the
    exact same feel as the JS-driven ones. */
export function themeToCssVars(theme: MotionUITheme): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const name of Object.keys(theme.transitions) as TransitionName[]) {
    const token = theme.transitions[name];
    vars[`--motion-ui-transition-${name}`] = cubicBezier(token.ease);
    /* ⛔ ROUND 9V · V-D3 + V-H5 · EVERY CSS DURATION IS SCALED BY TWO
       MULTIPLIERS, AND BEFORE THIS NEITHER OF THEM EXISTED IN CSS.
       `--motion-ui-gain` was emitted under a comment reading *"every duration
       in the product multiplies by this"* and **nothing multiplied by it** —
       a token with a claim and no mechanism, which is the third time this
       round the finding has been an absence rather than a presence.
       `--motion-ui-pace` is new and is V-D3: one number, set once in a media
       query, and every CSS transition in the product gets shorter on a phone.
       Both fold into the same `calc`, so a duration is scaled in exactly one
       place and JS keeps reading the raw token. */
    vars[`--motion-ui-transition-${name}-duration`] = `calc(${num(token.duration)}s * var(--motion-ui-gain, 1) * var(--motion-ui-pace, 1))`;
    const { easing, duration } = transitionToLinear(token);
    vars[`--motion-ui-transition-${name}-spring`] = easing;
    vars[`--motion-ui-transition-${name}-spring-duration`] = `calc(${num(duration)}s * var(--motion-ui-gain, 1) * var(--motion-ui-pace, 1))`;
  }
  for (const [name, value] of Object.entries(theme.stagger)) vars[`--motion-ui-stagger-${name}`] = `${num(value)}s`;
  for (const [name, value] of Object.entries(theme.travel)) vars[`--motion-ui-travel-${name}`] = `${num(value)}px`;
  /* unitless, so a CSS `transform: scale(var(--motion-ui-scale-press))` and a
     JS `whileTap={{ scale: theme.scale.press }}` are the same number */
  for (const [name, value] of Object.entries(theme.scale)) vars[`--motion-ui-scale-${name}`] = num(value);
  /* ⛔ V-H5 · so a pure-CSS transition can be killed by the same flag. Every
     duration in the product multiplies by this. */
  /* ⛔ ROUND ELEVEN · G1 · `--motion-ui-minimal` IS NOT EMITTED, AND IT IS THE
     SAME FAULT AS `--motion-ui-gain` A SECOND TIME. It was written to the root
     on every render and **read by nothing** — the kill-switch's CSS half is
     carried by `gain`, which every duration multiplies by. A property emitted
     so a stylesheet can read it, that no stylesheet reads, is a mechanism's
     costume. Caught by `scripts/dead.mjs` on its first run. */
  vars["--motion-ui-gain"] = theme.minimal ? "0" : "1";
  /* ⛔ `--motion-ui-pace` IS NOT EMITTED HERE, AND THAT IS THE WHOLE REASON IT
     WORKS. `MotionRoot` writes these vars as an INLINE style on the root, and
     an inline declaration beats a stylesheet rule — so emitting `pace: 1`
     silently defeated the media query that sets it to 0.84 on a phone.
     Measured at 390 before the fix: `--motion-ui-pace: 1`. The calc carries
     `var(--motion-ui-pace, 1)`, so the fallback is the default and CSS owns
     the override. A token that has a CSS default does not want a JS default
     as well. */
  return vars;
}

export function cssVarsToStyleString(theme: MotionUITheme): string {
  const body = Object.entries(themeToCssVars(theme)).map(([n, v]) => `  ${n}: ${v};`).join("\n");
  return `:root {\n${body}\n}`;
}

const UIThemeContext = createContext<MotionUITheme | null>(null);

export interface MotionUIThemeProviderProps { theme?: MotionUITheme; children: ReactNode }

export function MotionUIThemeProvider({ theme, children }: MotionUIThemeProviderProps) {
  return createElement(UIThemeContext.Provider, { value: theme ?? defaultTheme }, children);
}

const useThemeContext = (): MotionUITheme => useContext(UIThemeContext) ?? defaultTheme;

export interface ResolvedMotionUITheme extends MotionUITheme { motionMode: MotionMode }

export function useMotionUITheme(): ResolvedMotionUITheme {
  const theme = useThemeContext();
  const prefersReducedMotion = !!useReducedMotion();
  const motionMode = resolveReducedMotion(theme, prefersReducedMotion).strategy;
  return useMemo(() => ({ ...theme, motionMode }), [theme, motionMode]);
}

/** A named transition, ready to spread into `transition`. The spring drives
    travel; the baked linear `opacity` tween fades over the same perceived
    duration so both land together. Linear is deliberate — opacity is
    perceptually compressed, so an eased fade front-loads and reads as a pop. */
export function useMotionUITransition(name: TransitionName): UITransition {
  const theme = useThemeContext();
  const token = theme.transitions[name];
  return useMemo(() => {
    const { duration, stiffness, damping, ease } = token;
    return {
      type: "spring" as const, stiffness, damping, duration, ease,
      opacity: { type: "tween" as const, duration, ease: "linear" as const, inherit: true as const },
    };
  }, [token]);
}
