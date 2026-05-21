import { Queue, Worker, QueueEvents } from "bullmq";
import type Redis from "ioredis";
import type { RolloutPolicy } from "./policy";
import { logger } from "./logger";

export type CampaignJob = {
  campaignId: string;
  tenant: string;
  cohort: string;
  artifactId: string;
  deviceIds: string[];
  soakMs: number;
};

export function createCampaignQueue(redis: Redis, policy: RolloutPolicy) {
  const queue = new Queue<CampaignJob>("ota:campaigns", { connection: redis });
  const events = new QueueEvents("ota:campaigns", { connection: redis });

  const worker = new Worker<CampaignJob>("ota:campaigns", async (job) => {
    const { campaignId, cohort, deviceIds, soakMs } = job.data;
    logger.info({ campaignId, cohort, n: deviceIds.length }, "dispatch cohort");

    const accepted = await policy.gate(job.data);
    if (!accepted.ok) {
      logger.warn({ campaignId, reason: accepted.reason }, "policy gate rejected dispatch");
      throw new Error(`policy rejected: ${accepted.reason}`);
    }

    await dispatchToEdge(job.data);
    await sleep(soakMs);
    return { ok: true };
  }, { connection: redis, concurrency: Number(process.env.QUEUE_CONCURRENCY ?? 8) });

  worker.on("failed", (job, err) => logger.error({ job: job?.id, err }, "campaign job failed"));
  events.on("completed", ({ jobId }) => logger.debug({ jobId }, "campaign job completed"));

  return { queue, worker, events };
}

async function dispatchToEdge(_data: CampaignJob): Promise<void> {
  throw new Error("dispatchToEdge: dispatch driver not wired (WIP)");
}

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}
