import express from "express";
import pinoHttp from "pino-http";
import { logger } from "./logger";
import { connectPg } from "./db";
import { connectRedis } from "./redis";
import { createCampaignQueue } from "./queue";
import { mountCampaignRoutes } from "./routes/campaigns";
import { mountArtifactRoutes } from "./routes/artifacts";
import { mountCohortRoutes } from "./routes/cohorts";
import { mountIpkAppRoutes } from "./routes/ipk-apps";
import { mountChannelMapRoutes } from "./routes/channel-maps";
import { mountProIdiomRoutes } from "./routes/proidiom";
import { mountSiServerRoutes } from "./routes/si-server";
import { mountFleetRoutes } from "./routes/fleet";
import { mountSessionRoutes } from "./routes/sessions";
import { startReaper } from "./reaper";
import { loadRolloutPolicy } from "./policy";

const PORT = Number(process.env.PORT ?? 7301);

async function main() {
  const pg = await connectPg(process.env.PG_DSN!);
  const redis = await connectRedis(process.env.REDIS_URL!);
  const policy = await loadRolloutPolicy(pg);

  const queue = createCampaignQueue(redis, policy);

  const app = express();
  app.use(express.json({ limit: "8mb" }));
  app.use(pinoHttp({ logger }));

  mountCampaignRoutes(app, { pg, queue, policy });
  mountArtifactRoutes(app, { pg, queue });
  mountCohortRoutes(app, { pg, queue, policy });
  mountIpkAppRoutes(app, pg);
  mountChannelMapRoutes(app, pg);
  mountProIdiomRoutes(app, pg);
  mountSiServerRoutes(app, pg);
  mountFleetRoutes(app, pg);
  mountSessionRoutes(app, pg);

  app.get("/healthz", (_req, res) => res.json({ ok: true, region: process.env.PROCENTRIC_REGION ?? "auto" }));

  startReaper({ pg, queue, intervalMs: 30_000 });

  app.listen(PORT, () => logger.info({ port: PORT }, "ota-orchestrator listening"));
}

main().catch((err) => {
  logger.fatal({ err }, "boot failed");
  process.exit(1);
});
