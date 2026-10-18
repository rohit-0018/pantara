// Who runs a room: its owner company and the admins it names (SPEC §Societies). The one statement of the rule (26 Q-13).
export const RUNNER_ROLES = ["owner", "admin"] as const;
export const isRunner = (role: string | null | undefined): boolean => !!role && (RUNNER_ROLES as readonly string[]).includes(role);
