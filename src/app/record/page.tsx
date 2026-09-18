import { pageMeta } from "@/lib/surfaces";
export const metadata = pageMeta("record");

import { redirect } from "next/navigation";
import { ME } from "@/lib/seed";
export default function MyRecord() { redirect(`/record/${ME}`); }
