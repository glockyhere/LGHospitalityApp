import type { ClickHouseClient } from "@clickhouse/client";
import type { TelemetryFrame } from "@procentric/protocol";

export async function ingestBatch(ch: ClickHouseClient, tenant: string, events: TelemetryFrame["events"]) {
  if (events.length === 0) return;
  await ch.insert({
    table: "telemetry_events",
    format: "JSONEachRow",
    values: events.map((e) => ({
      tenant,
      device_id: e.deviceId,
      ts: e.ts,
      lane: e.lane,
      kind: e.kind,
      error_rate: e.errorRate ?? 0,
      payload: JSON.stringify(e.payload ?? {})
    }))
  });
}
