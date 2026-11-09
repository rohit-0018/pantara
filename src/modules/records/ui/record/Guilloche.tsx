const rose = (R: number, a: number, k: number, b: number, m: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 240; i++) {
    const t = (i / 240) * Math.PI * 2, r = R + a * Math.sin(k * t) + b * Math.cos(m * t);
    pts.push(`${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
};
const A = rose(70, 9, 18, 4, 7), B = rose(46, 6, 13, 3, 5);
const PLACED = [
  { shape: "#rg-a", at: "translate(150 250)" }, { shape: "#rg-a", at: "translate(150 250) rotate(10) scale(.86)" },
  { shape: "#rg-a", at: "translate(150 250) rotate(20) scale(1.18)" }, { shape: "#rg-b", at: "translate(150 250) rotate(7)" },
  { shape: "#rg-b", at: "translate(40 60) scale(1.3)" }, { shape: "#rg-b", at: "translate(270 430) rotate(15) scale(1.4)" },
  { shape: "#rg-a", at: "translate(285 70) rotate(30) scale(.7)" },
];

/** The credential's security pattern: overlapping sine rosettes in hairline strokes, purely decorative. */
export function Guilloche() {
  return (
    <svg aria-hidden className="rec-guil" viewBox="0 0 300 476" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth={0.5}>
      <defs><path id="rg-a" d={A} vectorEffect="non-scaling-stroke" /><path id="rg-b" d={B} vectorEffect="non-scaling-stroke" /></defs>
      {PLACED.map((p, i) => <use key={i} href={p.shape} transform={p.at} />)}
    </svg>
  );
}
