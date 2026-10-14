import * as React from "react";
export interface AnimateActivityProps { mode?: "visible" | "hidden"; layoutMode?: "pop" | "fade"; children?: React.ReactNode; transition?: any }
export function AnimateActivity(props: AnimateActivityProps): React.ReactElement | null;
