"use client";
// The project's chat, in place (client call 2026-11-24, 39:39 and 01:26:54: a real chat box on the right, answers without leaving the page):
// the project's own conversation, read and written here through the Studio's turn route; a suggested next step pressed is sent as the member's message.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { SidePanel } from "@/modules/agent/ui/SidePanel";
import { useFormCompany } from "@/ui/FormCompany";
import { ChatBox } from "@/modules/agent/ui/ChatBox";
import { SAID_YES, type CardState } from "@/modules/agent/ui/ProposalCard";
import { Turn, Waiting, AskChips, CHIP, asAsk, type ChatTurn } from "@/modules/agent/ui/TurnParts";
import { readTurn, foldTurn, waitingCard } from "@/modules/agent/ui/turnStream";
import { ModelPick } from "@/modules/agent/ui/ModelPick";
import type { Part } from "@/core/agent/turns";
import type { ModelChoice } from "@/core/engine/models";
import { weighed } from "@/core/engine/model-pick";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import type { Picked } from "@/modules/agent/ui/Attach";
import { openProjectAction } from "@/app/_actions/agent";

/** Read once by the Studio's project home (StudioChat), then dropped, so a reload never sends it twice. */
export const ASK_KEY = "pantara.studio.ask";

export type { ChatTurn };
// The chat itself is the Studio's own now (agent/ui/StudioColumn, design/34 cycle 2); this file keeps the column's frame and the key words
// from the project's Insights are left under for it.

/** The project's Studio column: the shared side panel (agent/ui/SidePanel) under the name "Studio", kept as it always was. */
export function StudioFrame({ title, children }: { title: string; children: ReactNode }) {
  return <SidePanel title={title} studio>{children}</SidePanel>;
}
