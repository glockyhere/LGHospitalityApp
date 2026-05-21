import type { Express } from "express";
import { z } from "zod";
import type { Pool } from "pg";
import type { createCampaignQueue } from "../queue";
import type { RolloutPolicy } from "../policy";
import { tx } from "../db";

const StageBody = z.object({
  tenant: z.string(),
  artifactId: z.string().uuid(),
  strategy: z.enum(["canary-1pct", "canary-5pct", "rolling-25pct", "blast"]),
  cohortSelector: z.object({
    groups: z.array(z.string()).optional(),
    channels: z.array(z.enum(["canary", "stable", "lts"])).optional(),
    excludeProperties: z.array(z.string()).optional()
  }).optional()
});

export function mountCampaignRoutes(
  app: Express,
  deps: { pg: Pool; queue: ReturnType<typeof createCampaignQueue>; policy: RolloutPolicy }
) {
  app.get("/v3/campaigns", async (req, res) => {
    const tenant = req.query.tenant as string;

    const { rows: campaignRows } = await deps.pg.query(
      `SELECT c.*,
              row_to_json(a.*)  AS artifact_row,
              row_to_json(pa.*) AS previous_artifact_row
       FROM ota_campaigns c
       JOIN ota_artifacts a   ON a.id = c.artifact_id
       LEFT JOIN ota_artifacts pa ON pa.id = c.previous_artifact_id
       WHERE c.tenant = $1
       ORDER BY c.started_at DESC LIMIT 200`,
      [tenant]
    );

    const ids = campaignRows.map((c) => c.id);
    const cohortsByCampaign = new Map<string, any[]>();
    if (ids.length > 0) {
      const { rows: cohortRows } = await deps.pg.query(
        `SELECT campaign_id, name, target_count, applied_count, error_count, promoted_at
         FROM ota_cohorts WHERE campaign_id = ANY($1::uuid[])`,
        [ids]
      );
      for (const r of cohortRows) {
        if (!cohortsByCampaign.has(r.campaign_id)) cohortsByCampaign.set(r.campaign_id, []);
        cohortsByCampaign.get(r.campaign_id)!.push({
          name: r.name,
          targetCount: r.target_count,
          appliedCount: r.applied_count,
          errorCount: r.error_count,
          promotedAt: r.promoted_at
        });
      }
    }

    res.json(campaignRows.map((c) => ({
      id: c.id,
      tenant: c.tenant,
      label: c.label,
      state: c.state,
      artifact: toArtifact(c.artifact_row),
      previousArtifact: c.previous_artifact_row ? toArtifact(c.previous_artifact_row) : null,
      strategy: c.strategy,
      cohorts: cohortsByCampaign.get(c.id) ?? [],
      startedAt: c.started_at
    })));
  });

  app.post("/v3/campaigns", async (req, res) => {
    const body = StageBody.parse(req.body);

    const campaignId = await tx(deps.pg, async (q) => {
      const { rows: [art] } = await q(`SELECT * FROM ota_artifacts WHERE id = $1`, [body.artifactId]);
      if (!art) throw new Error("artifact not found");
      const { rows: [row] } = await q(
        `INSERT INTO ota_campaigns (tenant, label, state, artifact_id, strategy, cohort_selector)
         VALUES ($1, $2, 'rolling-forward', $3, $4, $5) RETURNING id`,
        [body.tenant, `${art.semver} via ${body.strategy}`, body.artifactId, body.strategy, body.cohortSelector ?? {}]
      );
      return row.id as string;
    });

    await deps.queue.queue.add("stage", {
      campaignId,
      tenant: body.tenant,
      cohort: body.strategy.startsWith("canary") ? "canary" : "stable",
      artifactId: body.artifactId,
      deviceIds: [],
      soakMs: soakMsFor(body.strategy)
    });

    res.status(201).json({ campaignId });
  });

  app.post("/v3/campaigns/:id/rollback", async (req, res) => {
    const { id } = req.params;
    const { target, reason } = req.body as { target: string; reason: string };
    await deps.pg.query(
      `UPDATE ota_campaigns SET state='rolling-back', rollback_target=$2, rollback_reason=$3, rollback_started_at=now()
       WHERE id=$1`,
      [id, target, reason]
    );
    res.json({ ok: true });
  });
}

function toArtifact(r: any) {
  return {
    id: r.id,
    semver: r.semver,
    platform: r.platform,
    supportedModelSeries: r.supported_model_series,
    channel: r.channel,
    sha256: r.sha256,
    sizeBytes: Number(r.size_bytes),
    signingAuthority: r.signing_authority,
    proidiomCompatible: r.proidiom_compatible,
    epkFilename: r.epk_filename,
    registeredAt: r.registered_at
  };
}

function soakMsFor(strategy: string): number {
  switch (strategy) {
    case "canary-1pct": return 60 * 60_000;
    case "canary-5pct": return 30 * 60_000;
    case "rolling-25pct": return 15 * 60_000;
    case "blast": return 0;
    default: throw new Error(`unknown strategy ${strategy}`);
  }
}
