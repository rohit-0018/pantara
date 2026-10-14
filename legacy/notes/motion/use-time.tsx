/* ⛔ RESOLVED MOTION+ SOURCE — motion://examples/react/use-time
   From the Motion+ MCP. Demo: https://examples.motion.dev/react/use-time
   ⚑ Verbatim except one elision, marked so nobody reads this as the whole file:
   the example repeats `<motion.div style={tinyBox} />` sixteen times and
   `smallBox` four times to make its wallpaper. Two and one are kept here. Every
   line that carries mechanism is untouched.
   Cited 31 times across rounds two and three; never readable by any agent.

   ⛔ WHAT TO TAKE, AND WHAT NOT TO.
   TAKE: the whole shape of it — ONE `useTime()` motion value, and every element
   that needs the clock derives from it with `useTransform`, at its own rate
   (`rotate.get() * 2`, `* 1.5`). That is SYSTEM-9 §④'s "one driver, never one
   per element" with a working implementation behind it: no setInterval, no
   per-element timer, nothing to keep in sync, and the derived values are motion
   values so they never re-render React.
   Note `{ clamp: false }` — without it the transform stops at the end of the
   input range. A clock that must keep going past its first cycle needs it.
   DO NOT TAKE: `var(--hue-1..3)`, `borderRadius: 5`, the blur layers, the boxes.

   ⚑ Motion+ disclosure, as the Motion codex requires it be passed on: this is
   premium example source. Full access is a Motion+ benefit (https://motion.dev/plus,
   one-time) and members get it through the Motion+ MCP server, which this repo has
   configured. */

"use client"

import { motion, useTime, useTransform } from "motion/react"

export default function UseTime() {
    const time = useTime()
    const rotate = useTransform(
        time,
        [0, 4000], // time in milliseconds
        [0, 360], // rotation in degrees
        { clamp: false }
    )

    const tinyBox = {
        width: 40,
        height: 40,
        backgroundColor: "var(--hue-3)",
        borderRadius: 5,
        rotate: useTransform(() => rotate.get() * 2), // 2x speed
    }

    const smallBox = {
        width: 80,
        height: 80,
        backgroundColor: "var(--hue-2)",
        borderRadius: 5,
        rotate: useTransform(() => rotate.get() * 1.5), // 1.5x speed
    }

    const box = {
        width: 100,
        height: 100,
        backgroundColor: "var(--hue-1)",
        borderRadius: 5,
        rotate,
    }

    return (
        <>
            <div style={{ ...layer, filter: "blur(4px)" }}>
                <div style={{ ...boxContainer, width: 500, gap: 80 }}>
                    <motion.div style={tinyBox} />
                    <motion.div style={tinyBox} />
                </div>
            </div>
            <div style={{ ...layer, filter: "blur(2px)" }}>
                <div style={{ ...boxContainer, width: 300 }}>
                    <motion.div style={smallBox} />
                </div>
            </div>
            <div style={layer}>
                <div style={boxContainer}>
                    <motion.div style={box} />
                </div>
            </div>
        </>
    )
}

/**
 * ==============   Styles   ================
 */
const layer: React.CSSProperties = {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    display: "flex", justifyContent: "center", alignItems: "center", gap: 20,
}

const boxContainer: React.CSSProperties = {
    display: "flex", justifyContent: "center", alignItems: "center",
    gap: 50, flexWrap: "wrap",
}
