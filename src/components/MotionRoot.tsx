"use client";
import * as React from "react";
import { MotionUIThemeProvider, themeToCssVars } from "./motion-ui/ui-theme";
import theme from "../../motion.theme";

/* ⛔ ONE FEEL, MOUNTED ONCE.

   SOURCE: Motion UI's wiring instruction — mount `MotionUIThemeProvider` at the
   app root and every section below it resolves its transitions by name. The
   theme itself is `motion.theme.ts` at the repo root, which is where this
   product's motion is tuned and the only place it should be.

   It also emits the theme as `--motion-ui-*` custom properties on the root, so
   a CSS `:hover` and a JS spring share one feel exactly rather than two
   hand-matched approximations. The spring is compiled to a `linear()` easing by
   Motion's own generator — the same one driving the JS animations.

   ⛔ AT REST: this renders its children unchanged and paints a `<style>` of
   custom properties. It gates nothing, hides nothing and delays nothing. If the
   client bundle never runs, every surface below is exactly what the server
   sent. */

const VARS = themeToCssVars(theme);
const CSS = `:root{${Object.entries(VARS).map(([k, v]) => `${k}:${v}`).join(";")}}`;

export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <MotionUIThemeProvider theme={theme}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {children}
    </MotionUIThemeProvider>
  );
}
