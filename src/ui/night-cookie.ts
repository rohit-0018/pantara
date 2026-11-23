// The cookie that keeps a viewer's choice between the night theme and the light one: "off" is the light theme on every page.
// Its own plain module, so the server (ui/theme) reads the name itself: imported from a "use client" file it arrives as a client
// reference, not the string, and the choice was never found.
export const NIGHT_COOKIE = "pantara-night";
