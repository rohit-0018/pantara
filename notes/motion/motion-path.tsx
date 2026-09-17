/* ⛔ RESOLVED MOTION+ SOURCE — motion://examples/react/motion-path
   From the Motion+ MCP. Demo: https://examples.motion.dev/react/motion-path
   ⚑ Verbatim except one change, marked: the example writes the same 700-character
   `d` string out TWICE, once on the path and once inside `offsetPath`. It is
   hoisted to `D` here so the file can be read. Nothing else is touched — and the
   duplication is itself the lesson: the token's path and the line's path must be
   the same string or the token travels somewhere the line does not go.
   MotionScore B. Named by `flows` as the replacement for a frozen SMIL token.

   ⛔ WHAT TO TAKE, AND WHAT NOT TO.
   TAKE: the mechanism, which is the whole point — a DOM element carrying
   `offsetPath: path("<the same d string>")` and animated on `offsetDistance`
   from "0%" to "100%". It is driven by Motion, so it starts when the element
   MOUNTS, it can be tuned from `motion.theme.ts` like everything else, and it
   runs on the compositor.
   ⛔ WHY THIS MATTERS HERE: `<animateMotion>` is SMIL, which runs on the SVG
   DOCUMENT timeline, not on element mount. Measured on /flows: 60 samples over
   2.4s and every token circle was born at its destination x and never moved,
   because `begin="0s" dur="0.7s" fill="freeze"` had ended long before anyone
   pressed Run. Caught at `svg.getCurrentTime() = 0.47` a token crept 18px of a
   260px path. The animation's output was a function of how long the page had
   been open. Nothing in `motion.theme.ts` reaches SMIL, and
   `scripts/provenance.mjs` did not know it was an animation at all.
   Note also `pathLength: 0 → 1` on the `motion.path` itself — the line drawing
   itself end to end, which is the other half of the same gesture.
   DO NOT TAKE: `var(--hue-6)`, `var(--hue-6-transparent)`, `borderRadius: 10`,
   the 50×50 box, and above all `repeat: Infinity, repeatType: "reverse"` — a
   token that loops for ever says the run never ends.

   ⚑ Motion+ disclosure, as the Motion codex requires it be passed on: this is
   premium example source. Full access is a Motion+ benefit (https://motion.dev/plus,
   one-time) and members get it through the Motion+ MCP server, which this repo has
   configured. */

import { Transition } from "motion/react"
import * as motion from "motion/react-client"

const transition: Transition = {
    duration: 4,
    repeat: Infinity,
    repeatType: "reverse",
    ease: "easeInOut",
}

const D = "M 239 17 C 142 17 48.5 103 48.5 213.5 C 48.5 324 126 408 244 408 C 362 408 412 319 412 213.5 C 412 108 334 68.5 244 68.5 C 154 68.5 102.68 135.079 99 213.5 C 95.32 291.921 157 350 231 345.5 C 305 341 357.5 290 357.5 219.5 C 357.5 149 314 121 244 121 C 174 121 151.5 167 151.5 213.5 C 151.5 260 176 286.5 224.5 286.5 C 273 286.5 296.5 253 296.5 218.5 C 296.5 184 270 177 244 177 C 218 177 197 198 197 218.5 C 197 239 206 250.5 225.5 250.5 C 245 250.5 253 242 253 218.5"

export default function MotionPath() {
    return (
        <div style={{ position: "relative" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="451" height="437">
                <motion.path
                    d={D}
                    fill="transparent"
                    strokeWidth="12"
                    stroke="var(--hue-6-transparent)"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={transition}
                />
            </svg>
            <motion.div
                style={box}
                initial={{ offsetDistance: "0%", scale: 2.5 }}
                animate={{ offsetDistance: "100%", scale: 1 }}
                transition={transition}
            />
        </div>
    )
}

/**
 * ==============   Styles   ================
 */

const box: React.CSSProperties = {
    width: 50,
    height: 50,
    backgroundColor: "var(--hue-6)",
    borderRadius: 10,
    position: "absolute",
    top: 0,
    left: 0,
    offsetPath: `path("${D}")`,
}
