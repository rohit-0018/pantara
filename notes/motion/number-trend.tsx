/* ⛔ RESOLVED MOTION+ SOURCE — motion://examples/react/number-trend
   Pasted verbatim from the Motion+ MCP. Demo: https://examples.motion.dev/react/number-trend
   Cited 26 times; never readable by any agent.

   ⛔ WHAT TO TAKE.
   `trend` on `AnimateNumber` is the whole point and it is the thing five tabs
   asked for without being able to read it: -1 / 0 / 1 decides which way the
   digits roll, INDEPENDENTLY of whether the value went up or down. `0` is auto.
   That matters here because a figure falling can be good news (jobs owed) and a
   figure rising can be bad (days overdue), and the direction of the roll is the
   sentence the number is making. Also take `fontVariantNumeric: "tabular-nums"`
   — without it a rolling figure re-flows its neighbours on every digit.
   And the `layoutId` pill: one shared element travelling between segments,
   spring bounce 0.2 over 0.4s, which is the segmented-control pattern several
   tabs proposed for lens and band switches.

   DO NOT TAKE: `#0cdcf7`, `borderRadius: 1000`, `var(--layer)`, `fontSize: 120`.
   Pantara's pill is `--r-pill`, its accent is Persimmon, and its display sizes
   are in `globals.css`.

   ⚑ Motion+ disclosure: premium example source, a Motion+ benefit
   (https://motion.dev/plus), delivered through the Motion+ MCP server. */

"use client"

import { AnimateNumber } from "motion-plus/react"
import { motion } from "motion/react"
import { useState } from "react"

type Trend = -1 | 0 | 1

const trendOptions: { label: string; value: Trend }[] = [
    { label: "Auto", value: 0 },
    { label: "Up", value: 1 },
    { label: "Down", value: -1 },
]

export default function NumberTrend() {
    const [value, setValue] = useState(0)
    const [trend, setTrend] = useState<Trend>(0)

    return (
        <div style={container}>
            <AnimateNumber style={number} trend={trend}>
                {value}
            </AnimateNumber>
            <div style={controls}>
                <div style={pillGroup}>
                    <span style={pillLabel}>Trend</span>
                    <div style={pillTrack}>
                        {trendOptions.map((option) => (
                            <button
                                key={option.label}
                                style={pill}
                                onPointerDown={() => setTrend(option.value)}
                            >
                                {trend === option.value && (
                                    <motion.span
                                        layoutId="trend-pill"
                                        style={activePillBg}
                                        transition={{
                                            type: "spring",
                                            bounce: 0.2,
                                            duration: 0.4,
                                        }}
                                    />
                                )}
                                <span style={pillText}>{option.label}</span>
                            </button>
                        ))}
                    </div>
                    <motion.button
                        style={changeButton}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onPointerDown={() =>
                            setValue(Math.floor(Math.random() * 101))
                        }
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="m18 14 4 4-4 4" />
                            <path d="m18 2 4 4-4 4" />
                            <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />
                            <path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />
                            <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />
                        </svg>
                    </motion.button>
                </div>
            </div>
        </div>
    )
}

/** ==============   Styles   ================ */

const container: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 40,
}

const number: React.CSSProperties = {
    fontSize: 120,
    fontVariantNumeric: "tabular-nums",
}

const controls: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 16,
}

const changeButton: React.CSSProperties = {
    padding: 8,
    borderRadius: 1000,
    backgroundColor: "#0cdcf733",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: "#0cdcf7",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
}

const pillGroup: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 10,
}

const pillLabel: React.CSSProperties = { fontSize: 14, opacity: 0.5 }

const pillTrack: React.CSSProperties = {
    display: "flex",
    backgroundColor: "var(--layer)",
    borderRadius: 1000,
    padding: 4,
}

const pill: React.CSSProperties = {
    position: "relative",
    padding: "6px 16px",
    borderRadius: 1000,
    border: "none",
    backgroundColor: "transparent",
    fontSize: 14,
    cursor: "pointer",
}

const activePillBg: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: 1000,
    backgroundColor: "#0cdcf733",
}

const pillText: React.CSSProperties = { position: "relative" }
