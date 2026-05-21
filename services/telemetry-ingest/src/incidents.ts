import type Redis from "ioredis";
import type { TelemetryFrame } from "@procentric/protocol";

const RULES = [
  { name: "boot-loop", match: (e: TelemetryFrame["events"][number]) => e.kind === "boot" && (e.errorRate ?? 0) > 0.4, severity: "P1" as const },
  { name: "channel-drop", match: (e: TelemetryFrame["events"][number]) => e.kind === "channel" && e.payload?.dropped === true, severity: "P2" as const },
  { name: "firmware-rollback", match: (e: TelemetryFrame["events"][number]) => e.kind === "firmware" && e.payload?.action === "rollback", severity: "P3" as const }
];

export async function evaluateIncidentRules(redis: Redis, tenant: string, events: TelemetryFrame["events"]) {
  for (const e of events) {
    for (const r of RULES) {
      if (!r.match(e)) continue;
      const key = `incident:${tenant}:${r.name}:${e.deviceId}`;
      const created = await redis.set(key, "1", "EX", 300, "NX");
      if (created) {
        await redis.lpush(`incident-feed:${tenant}`, JSON.stringify({
          id: crypto.randomUUID(),
          severity: r.severity,
          summary: `${r.name} on ${e.deviceId}`,
          affectedDeviceCount: 1,
          openedAt: new Date().toISOString()
        }));
      }
    }
  }
}
