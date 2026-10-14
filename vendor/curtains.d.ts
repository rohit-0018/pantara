export interface WipeOptions { direction?: "left" | "right" | "up" | "down" }
export interface CurtainEffect { kind: string; direction: string }
export function wipe(opts?: WipeOptions): CurtainEffect;
export function curtains(update: () => void, opts?: { effect?: CurtainEffect; scope?: Element | null }): Promise<void>;
