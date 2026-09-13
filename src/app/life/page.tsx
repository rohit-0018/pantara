import { redirect } from "next/navigation";
import { ME } from "@/lib/seed";
export default function Life() { redirect(`/life/${ME}`); }
