export interface SplitTextOptions { wordClass?: string; lineClass?: string; charClass?: string; splitChars?: boolean }
export interface SplitTextResult { words: HTMLElement[]; lines: HTMLElement[]; chars: HTMLElement[] }
export function splitText(el: HTMLElement, opts?: SplitTextOptions): SplitTextResult;
