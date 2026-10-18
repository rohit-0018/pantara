import pino from "pino";
import { env } from "./env";

// JSON logs; never emails, bodies or raw IPs (design/13 B10). A mail's `to` is an address too, so it is redacted wherever it rides (26 Q-30).
export const log = pino({
  level: env().LOG_LEVEL,
  base: { app: "pantara", env: env().APP_ENV },
  redact: { paths: ["email", "password", "token", "to", "*.email", "*.password", "*.token", "*.to"], censor: "[redacted]" },
});
