"use client";
// Whether the company acted as is on House, for client pieces that link differently (the Studio sidebar's Insights).
import { createContext, useContext } from "react";

const Ctx = createContext(false);
export const PaidPlanProvider = ({ house, children }: { house: boolean; children: React.ReactNode }) => <Ctx.Provider value={house}>{children}</Ctx.Provider>;
export const useHouse = () => useContext(Ctx);
