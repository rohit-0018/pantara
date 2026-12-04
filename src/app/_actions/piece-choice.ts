import { cookies } from "next/headers";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import { MODEL_COOKIE } from "@/core/engine/model-pick";
import { viewer } from "@/core/session";

/** The picked model and Best quality a piece is quoted with (client 2026-12-02); the act checks the model against the list. */
export async function pieceChoice(): Promise<{ __model?: string; __best: boolean }> {
  const [jar, actor] = await Promise.all([cookies(), viewer()]); const m = jar.get(MODEL_COOKIE)?.value;
  return { ...(m && { __model: m.slice(0, 200) }), __best: actor?.settings.bestQuality !== false };
}
