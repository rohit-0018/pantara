// The composer's Connectors menu, read for the viewer; nothing when this host offers no app and the member connected none.
import type { Actor } from "@/core/session";
import { appsOf } from "../apps";
import { ConnectorsMenu } from "./ConnectorsMenu";

export async function StudioConnectors({ actor, to }: { actor: Actor; to?: string }) {
  return <ConnectorsMenu apps={await appsOf(actor, to ?? "/studio")} />;
}
