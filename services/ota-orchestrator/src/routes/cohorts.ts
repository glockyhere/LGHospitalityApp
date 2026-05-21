import type { Express } from "express";
import type { Pool } from "pg";
import type { createCampaignQueue } from "../queue";
import type { RolloutPolicy } from "../policy";

export function mountCohortRoutes(
  app: Express,
  deps: { pg: Pool; queue: ReturnType<typeof createCampaignQueue>; policy: RolloutPolicy }
) {
  app.get("/v3/campaigns/:id/cohorts", async (req, res) => {
    const { rows } = await deps.pg.query(
      `SELECT name, target_count, applied_count, error_count, promoted_at, last_progress_at
       FROM ota_cohorts WHERE campaign_id = $1 ORDER BY name`,
      [req.params.id]
    );
    res.json(rows.map((r) => ({
      name: r.name,
      targetCount: r.target_count,
      appliedCount: r.applied_count,
      errorCount: r.error_count,
      promotedAt: r.promoted_at,
      lastProgressAt: r.last_progress_at
    })));
  });

  app.post("/v3/campaigns/:id/cohorts/:name/promote", async (req, res) => {
    await deps.pg.query(
      `UPDATE ota_cohorts SET promoted_at = now() WHERE campaign_id = $1 AND name = $2`,
      [req.params.id, req.params.name]
    );
    res.json({ ok: true });
  });
}
