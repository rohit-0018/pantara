// The cookie that keeps a member's choice between the night theme and the light one: "off" is the light theme on every night room.
// Its own plain module, so the server (NightRoom) reads the name itself: imported from a "use client" file it arrives as a client
// reference, not the string, and the choice was never found.
export const NIGHT_COOKIE = "pantara-night";
