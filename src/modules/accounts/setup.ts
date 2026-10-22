// What is left to set up on an account, said as steps on the Settings band (Settings revamp 2026-10-22): each step done or not, and the
// one place that does it. Only what a person can do themselves: a check an operator records is "Start", never "Pass".
export type SetupStep = { key: string; label: string; done: boolean; href: string; act: string };

export function setupSteps(a: {
  verified: boolean; hasPassword: boolean; logins: string[]; twoFactor: boolean; workCard: boolean;
  personChecked: boolean; company: { solo: boolean; checked: boolean } | null; onboarded?: boolean;
}): SetupStep[] {
  return [
    ...(a.onboarded === false ? [{ key: "start", label: "Finish getting started", done: false, href: "/start", act: "Continue" }] : []),
    ...(a.verified ? [] : [{ key: "email", label: "Confirm your email", done: false, href: "/verify", act: "Confirm" }]),
    { key: "signin", label: a.hasPassword ? "Password set" : a.logins.length ? `Signing in with ${a.logins[0]}` : "A password", done: a.hasPassword || a.logins.length > 0, href: "/settings#security", act: "Set one" },
    { key: "2fa", label: a.twoFactor ? "Second factor on" : "Second factor", done: a.twoFactor, href: "/settings#security", act: "Turn on" },
    { key: "card", label: a.workCard ? "Work card written" : "Your work card", done: a.workCard, href: "/settings#account", act: "Write it" },
    { key: "person", label: a.personChecked ? "You are checked" : "Your identity check", done: a.personChecked, href: "/settings#verification", act: "Start" },
    ...(a.company && !a.company.solo ? [{ key: "entity", label: a.company.checked ? "Company checked" : "The company's check", done: a.company.checked, href: "/settings#verification", act: "Start" }] : []),
  ];
}

/** Two letters for a person's square: the first of the first two words of the name, else the address's first letter. */
export function initialsOf(name: string | null, email: string): string {
  const words = (name ?? "").trim().split(/\s+/).filter((w) => /\p{L}/u.test(w));
  if (words.length) return words.slice(0, 2).map((w) => [...w.replace(/^[^\p{L}]+/u, "")][0]!.toUpperCase()).join("");
  return (email.trim()[0] ?? "?").toUpperCase();
}
