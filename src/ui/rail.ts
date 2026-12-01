// Whether the viewer folded the rail away (ui/RailFrame), read by the root layout before anything is drawn, so a page arrives with the rail
// where the viewer left it and nothing shifts once it loads.
import { cookies } from "next/headers";
import { RAIL_COOKIE, PINS_COOKIE } from "./rail-cookie";
import { readPins } from "./nav-places";

/** The rail stays out unless this viewer hid it. */
export async function railHidden() { return (await cookies()).get(RAIL_COOKIE)?.value === "hidden"; }

/** What this viewer pinned to the rail (Everywhere you can get to), read before the rail is drawn. */
export async function railPins() { return readPins((await cookies()).get(PINS_COOKIE)?.value); }
