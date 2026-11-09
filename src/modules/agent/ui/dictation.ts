export function mergeDictation(base: string, spoken: string, interim: string): string {
  const said = (spoken + interim).trim();
  if (!said) return base;
  return base && !/\s$/.test(base) ? `${base} ${said}` : base + said;
}
