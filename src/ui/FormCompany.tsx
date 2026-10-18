"use client";
// The company the page was drawn for, from the session at render time (27 P-1, P-2): every ActForm sends it, so a form left open while
// the device switched company (another tab, a notice link, a removal) is refused instead of being done as the other company.
import { createContext, useContext } from "react";

const Ctx = createContext("");

export function FormCompanyProvider({ companyId, children }: { companyId: string | null; children: React.ReactNode }) {
  return <Ctx.Provider value={companyId ?? ""}>{children}</Ctx.Provider>;
}

/** "" when the page was drawn for no company (signed out, a personal page): the act then checks nothing. */
export const useFormCompany = () => useContext(Ctx);
