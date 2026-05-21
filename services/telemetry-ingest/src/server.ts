import Fastify from "fastify";
import websocket from "@fastify/websocket";
import { createClient } from "@clickhouse/client";
import Redis from "ioredis";
import { decodeWireFrame, TelemetryFrame } from "@procentric/protocol";
import { ingestBatch } from "./ingest";
import { evaluateIncidentRules } from "./incidents";

const ch = createClient({
  url: process.env.CLICKHOUSE_URL!,
  database: process.env.CLICKHOUSE_DATABASE ?? "procentric_telemetry"
});
const redis = new Redis(process.env.REDIS_URL!);

const app = Fastify({ logger: true, bodyLimit: 16 * 1024 * 1024 });
await app.register(websocket);

app.get("/v3/telemetry/stream", { websocket: true }, (conn, req) => {
  const tenant = (req.query as Record<string, string>).tenant;
  if (!tenant) { conn.socket.close(1008, "tenant required"); return; }

  conn.socket.on("message", async (raw: Buffer) => {
    const frame = decodeWireFrame(raw) as TelemetryFrame;
    if (frame.kind !== "telemetry") return;
    await ingestBatch(ch, tenant, frame.events);
    await evaluateIncidentRules(redis, tenant, frame.events);
  });
});

app.get("/v3/telemetry/incidents", async (req, reply) => {
  const { tenant } = req.query as { tenant: string };
  const raw = await redis.lrange(`incident-feed:${tenant}`, 0, 100);
  reply.send(raw.map((s: string) => JSON.parse(s)));
});

app.get("/v3/telemetry/window", async (req, reply) => {
  const { tenant, window } = req.query as { tenant: string; window: "1h" | "24h" | "7d" };
  const interval = window === "1h" ? "1 HOUR" : window === "24h" ? "24 HOUR" : "7 DAY";
  const result = await ch.query({
    query: `
      SELECT lane, toStartOfInterval(ts, INTERVAL 5 MINUTE) AS bucket, avg(error_rate) AS err
      FROM telemetry_events
      WHERE tenant = {tenant:String} AND ts > now() - INTERVAL ${interval}
      GROUP BY lane, bucket ORDER BY lane, bucket
    `,
    query_params: { tenant },
    format: "JSONEachRow"
  });
  const rows = await result.json<{ lane: string; bucket: string; err: number }>();

  const lanes = new Map<string, Array<{ startedAt: string; errorRate: number }>>();
  for (const r of rows) {
    if (!lanes.has(r.lane)) lanes.set(r.lane, []);
    lanes.get(r.lane)!.push({ startedAt: r.bucket, errorRate: r.err });
  }
  reply.send({
    lanes: [...lanes.entries()].map(([name, buckets]) => ({ name, buckets }))
  });
});

app.listen({ port: Number(process.env.PORT ?? 7303), host: "0.0.0.0" });
