// Light by default, dark or the device's own when chosen; kept per device in a plain cookie so the server paints the right one first.
export const THEME_COOKIE = "theme";
export type Theme = "system" | "light" | "dark";
export const THEMES: readonly Theme[] = ["light", "dark", "system"];
export const themeOf = (v: string | undefined): Theme => (v === "dark" || v === "system" ? v : "light");
