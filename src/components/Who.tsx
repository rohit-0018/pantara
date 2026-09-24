"use client";
/* ─── ROUND 32 · P2 · WHETHER THE PERSON LOOKING HAS AN ACCOUNT ─────────────

   ⛔ **THE CHROME HAD TO KNOW AND `Shell` MAY NOT BE THE ONE TO ASK.** *Round 28
   `L5`: an async child of that synchronous shell is a streaming boundary in the
   header of EVERY route — driven, it put a React warning on fifteen of them and
   moved `walk` rule 7 between runs.* **So the read happens where it already
   happens: `app/layout.tsx` is async, it already awaits `bellState()`, and it
   already wraps the whole tree in one client provider for the bell.**

   ⚑ **THIS IS A SECOND PROVIDER RATHER THAN A FIELD ON THE FIRST.** *The bell's
   value is notices; this is who is looking. Two facts with one home is how a
   fact ends up disagreeing with itself.*

   ⛔ **AND IT IS A BOOLEAN, NOT A MEMBER.** *Nothing in the chrome needs a handle
   — `Rail` already has one and does its own gating. Handing a client provider
   the member would put the member in every page's chunk for no reader.*   */
import * as React from "react";

const Ctx = React.createContext(false);

export function Who({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  return <Ctx.Provider value={signedIn}>{children}</Ctx.Provider>;
}

/** ⛔ FALSE IS THE DEFAULT AND IT IS THE SAFE ONE. *A component rendered outside
 *  the provider shows a visitor what a visitor gets, which is the failure that
 *  leaks nothing.* */
export const useSignedIn = (): boolean => React.useContext(Ctx);
