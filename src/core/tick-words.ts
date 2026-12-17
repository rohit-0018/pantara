// The owner's tick before work goes out (Checklist 54, design/53), in one place: the confirm sheet, the post forms, a Rule that starts work,
// and the acts' refusal all say it in these words. Client-safe: no database here.

/** What the owner ticks. */
export const TICK_WORDS = "I've checked these, and any dispute will be judged on what's written here.";
/** What an act says when the tick is missing. */
export const UNTICKED = "Tick that you've checked the checklist, deliverables, measures, price and deadline: any dispute is judged on what is written there.";
