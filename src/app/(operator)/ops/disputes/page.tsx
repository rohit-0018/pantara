// Disputes are decided in the money queue; the address an operator types goes there (status report 2026-12-11, B19).
import { redirect } from "next/navigation";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export default async function Disputes() { await operatorOnly(); redirect("/ops/money#disputes"); }
