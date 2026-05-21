import type { Pool } from "pg";
import type { createCampaignQueue } from "./queue";
import { logger } from "./logger";

export function startReaper(args: { pg: Pool; queue: ReturnType<typeof createCampaignQueue>; intervalMs: number }) {
  const tick = async () => {
    try {
      const { rowCount } = await args.pg.query(
        `UPDATE ota_campaigns SET state = 'halted', halted_at = now()
         WHERE state IN ('rolling-forward','pinned')
           AND last_progress_at < now() - interval '20 minutes'`
      );
      if (rowCount) logger.warn({ rowCount }, "reaper halted stale campaigns");
    } catch (err) {
      logger.error({ err }, "reaper tick failed");
    }
  };
  setInterval(tick, args.intervalMs);
}
