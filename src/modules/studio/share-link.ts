// A shared piece's address (studio.shareWork): the path the app serves, and the whole address the receipt and ai_results say, so the model
// repeats the real link and never makes one up (prod 2026-12-01).
import { env } from "@/core/env";

export const shareHref = (handle: string, id: string) => `/p/${handle}/${id}`;
export const shareUrl = (handle: string, id: string) => `${env().APP_URL.replace(/\/$/, "")}${shareHref(handle, id)}`;
