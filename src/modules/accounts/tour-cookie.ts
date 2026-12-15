// The cookie that says this viewer finished or skipped the tour (./ui/tour), so it never offers itself again. Its own plain module, as
// the rail's is (ui/rail-cookie), so the server reads the name without reaching into a client file.
export const TOUR_COOKIE = "pantara-tour";
/** The person's event that says the tour was offered to them (acts/tour seeTour): it never offers itself to them again, on any device. */
export const TOUR_SEEN = "person.tour_seen";
