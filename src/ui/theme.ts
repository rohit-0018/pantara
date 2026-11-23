// The viewer's theme, night or light, for the whole of Pantara (2026-11-18). It was worn page by page, and walking between places painted
// the wait in the light theme before the page arrived dark; now the root layout reads this one cookie on every request, so the root
// element leaves the server already wearing the theme and no page, loading screen or walk between them can paint the other one.
import { cookies } from "next/headers";
import { NIGHT_COOKIE } from "./night-cookie";

/** Whether this viewer wears the night theme: yes unless they switched to the light one (ThemeSwitch). */
export async function nightOn() { return (await cookies()).get(NIGHT_COOKIE)?.value !== "off"; }
