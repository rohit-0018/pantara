/* ⛔ RESOLVED MOTION+ SOURCE — motion://examples/react/exit-animation
   From the Motion+ MCP, 2026-09-18. Demo: https://examples.motion.dev/react/exit-animation
   MotionScore S. ⚑ Verbatim.

   ⛔ CITED 70 TIMES ACROSS ROUNDS TWO AND THREE — the single most-referenced
   URI in this repo — and no agent has ever been able to read it. Every
   disclosure, every rotating strip, every modal and every thread reply in this
   product says "motion://examples/react/exit-animation" in a comment. This is
   what is behind the name.

   ⛔ WHAT TO TAKE: the `initial` / `animate` / `exit` TRIPLE under
   `AnimatePresence`, and `initial={false}` on the presence wrapper so the first
   render does not animate — which is the half everybody forgets and the half
   that keeps a served page from playing an entrance it did not earn.
   ⚑ AND WHAT THIS PRODUCT MUST NOT TAKE: `initial={{ opacity: 0, scale: 0 }}`.
   Motion renders `initial` into the SERVED HTML, so on a mounted-at-load
   element that is standing rule 1 broken by the example itself. It is correct
   in the example because the box mounts on a click. Here it is only ever
   correct for something that genuinely mounts after an interaction.
   DO NOT TAKE: `var(--hue-5)`, `borderRadius: "10px"`, the 100×100 box.

   ⚑ Motion+ disclosure, as the Motion codex requires it be passed on: this is
   premium example source. Full access is a Motion+ benefit
   (https://motion.dev/plus, one-time) and members get it through the Motion+
   MCP server, which this repo has configured. */

"use client"

import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

export default function ExitAnimation() {
    const [isVisible, setIsVisible] = useState(true)

    return (
        <div style={container}>
            <AnimatePresence initial={false}>
                {isVisible ? (
                    <motion.div
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0 }}
                        style={box}
                        key="box"
                    />
                ) : null}
            </AnimatePresence>
            <motion.button
                style={button}
                onClick={() => setIsVisible(!isVisible)}
                whileTap={{ y: 1 }}
            >
                {isVisible ? "Hide" : "Show"}
            </motion.button>
        </div>
    )
}

/**
 * ==============   Styles   ================
 */

const container: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    width: 100,
    height: 160,
    position: "relative",
}

const box: React.CSSProperties = {
    width: 100,
    height: 100,
    backgroundColor: "var(--hue-5)",
    borderRadius: "10px",
}

const button: React.CSSProperties = {
    backgroundColor: "var(--hue-5)",
    borderRadius: "10px",
    padding: "10px 20px",
    color: "var(--black)",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
}
