import * as React from "react";
export interface AnimateViewProps { children?: React.ReactNode; transition?: any; enter?: Record<string, any>; exit?: Record<string, any>; name?: string; share?: { transition?: any }; className?: string; style?: React.CSSProperties; key?: React.Key }
export function AnimateView(props: AnimateViewProps): React.ReactElement;
