// "Where it sits" when nothing comes before the job: what that means in the job's own state (QA 15 Dec L-P1).
const LINE: Record<string, string> = {
  draft: "Once it is posted, it can be taken at once.",
  open: "It can be taken the moment somebody wants it.",
  accepted: "Nothing held it up: it is taken and the work is under way.",
  delivered: "Nothing held it up: the work is handed in and waits on both ticks.",
  confirmed: "Nothing held it up: both sides confirmed the work.",
  paid: "Nothing held it up: the work is done and paid.",
  disputed: "Nothing held it up: the work is in dispute, and a person at Pantara decides it.",
  withdrawn: "Nothing held it up: the job was withdrawn or cancelled.",
  expired: "Nothing held it up: it expired with nobody taking it.",
  handed_back: "Nothing held it up: it was handed back before it was delivered.",
};
export const nothingFirstLine = (state: string): string => LINE[state] ?? "Nothing comes before it.";
