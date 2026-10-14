import * as React from "react";
import type { MotionValue } from "motion/react";
type Transition = any;
export interface AnimateNumberProps { children: number; format?: Intl.NumberFormatOptions; locales?: string | string[]; transition?: Transition; className?: string; style?: React.CSSProperties; as?: any }
export function AnimateNumber(p: AnimateNumberProps): React.ReactElement;
export interface TickerProps { items: React.ReactNode[]; velocity?: number; hoverFactor?: number; gap?: number; fade?: number; style?: React.CSSProperties; className?: string; direction?: "left" | "right"; overflow?: boolean }
export function Ticker(p: TickerProps): React.ReactElement;
export function useTickerItem(): { offset: MotionValue<number>; props: { style: React.CSSProperties } };
export interface ScrambleTextProps { children: React.ReactNode; active?: boolean; duration?: number; interval?: number; chars?: string; as?: any; style?: React.CSSProperties; className?: string }
export function ScrambleText(p: ScrambleTextProps): React.ReactElement;
export interface TypewriterProps { children: React.ReactNode; play?: boolean; speed?: "slow" | "normal" | "fast" | number; variance?: "none" | "natural"; cursorBlinkRepeat?: number; as?: any; style?: React.CSSProperties; className?: string }
export function Typewriter(p: TypewriterProps): React.ReactElement;
export function usePointerPosition(): { x: MotionValue<number>; y: MotionValue<number> };
export function useMagneticPull(ref: React.RefObject<HTMLElement | null>, strength?: number, radius?: number): { x: MotionValue<number>; y: MotionValue<number> };
export interface CarouselProps { items: React.ReactNode[]; children?: React.ReactNode; gap?: number; fade?: number; className?: string; style?: React.CSSProperties; itemSize?: "manual" | "auto" | number; safeMargin?: number; overflow?: boolean }
export function Carousel(p: CarouselProps): React.ReactElement;
export function useCarousel(): { nextPage: () => void; prevPage: () => void; isNextActive: boolean; isPrevActive: boolean };
export function useCursorState(): { zone: string | null };
export interface CursorProps { children?: React.ReactNode; follow?: boolean; spring?: { stiffness?: number; damping?: number }; className?: string; style?: React.CSSProperties; magnetic?: { morph?: boolean; snap?: number } }
export function Cursor(p: CursorProps): React.ReactElement | null;
