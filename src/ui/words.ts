// Counts and names in sentences: "1 member", "2 members"; "Tefa Alpha Works'", "Northwind's" (walkthrough 22 F, C-7).

/** A count with its noun, singular for one: `plural(1, "member")` is "1 member". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Just the noun for a count, for a figure shown apart from its label. */
export const noun = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

/** A name that owns something: a name ending in s takes the apostrophe alone. */
export const possessive = (name: string) => (/s$/i.test(name.trim()) ? `${name}'` : `${name}'s`);
