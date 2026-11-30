// The cookie that keeps a viewer's choice to fold the rail away: "hidden" is the page at full width on every page. Its own plain module, as
// the night cookie is (ui/night-cookie), so the server (ui/rail) reads the name itself and not a client reference.
export const RAIL_COOKIE = "pantara-rail";

/** The places this viewer pinned to the rail or took off it (ui/nav-places readPins). */
export const PINS_COOKIE = "pantara-pins";
