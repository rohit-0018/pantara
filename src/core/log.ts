import pino from "pino";
import { env } from "./env";

// JSON logs; never emails, bodies or raw IPs (design/13 B10).
export const log = pino({
  level: env().LOG_LEVEL,
  base: { app: "pantara", env: env().APP_ENV },
  redact: { paths: ["email", "password", "token", "*.email", "*.password", "*.token"], censor: "[redacted]" },
});
