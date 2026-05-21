import pino from "pino";
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { service: "ota-orchestrator", region: process.env.PROCENTRIC_REGION ?? "auto" },
  redact: ["req.headers.authorization", "req.headers['x-procentric-sig']"]
});
