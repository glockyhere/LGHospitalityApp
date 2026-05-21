import type { Express } from "express";
import { z } from "zod";
import type { Pool } from "pg";
import type { createCampaignQueue } from "../queue";

const RegisterBody = z.object({
  semver: z.string().regex(/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/),
  platform: z.enum([
    "procentric-smart-v2", "procentric-smart-v3",
    "procentric-stay-v1", "procentric-stay-v2",
    "webos-signage-3.2", "webos-signage-4.1",
    "webos-hospitality-6.0", "webos-hospitality-22"
  ]),
  supportedModelSeries: z.array(z.string()).min(1),
  channel: z.enum(["canary", "stable", "lts"]),
  sha256: z.string().length(64),
  sizeBytes: z.number().int().positive(),
  signingAuthority: z.string(),
  tenantFingerprint: z.string(),
  epkFilename: z.string().regex(/^[A-Za-z0-9._-]+\.epk$/),
  proidiomCompatible: z.boolean().default(true)
});

export function mountArtifactRoutes(
  app: Express,
  deps: { pg: Pool; queue: ReturnType<typeof createCampaignQueue> }
) {
  app.get("/v3/artifacts", async (req, res) => {
    const tenant = req.query.tenant as string;
    const channel = req.query.channel as string | undefined;
    const { rows } = await deps.pg.query(
      `SELECT id, semver, platform, supported_model_series, channel, sha256, size_bytes,
              signing_authority, proidiom_compatible, epk_filename, registered_at
       FROM ota_artifacts WHERE tenant = $1 AND ($2::text IS NULL OR channel = $2)
       ORDER BY registered_at DESC LIMIT 100`,
      [tenant, channel ?? null]
    );
    res.json(rows.map((r) => ({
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
    })));
  });

  app.post("/v3/artifacts", async (req, res) => {
    const body = RegisterBody.parse(req.body);
    const tenant = (req.headers["x-procentric-tenant"] as string | undefined) ?? (req.body.tenant as string);
    if (!tenant) return res.status(400).json({ error: "tenant required" });

    const { rows: [row] } = await deps.pg.query(
      `INSERT INTO ota_artifacts
         (tenant, semver, platform, supported_model_series, channel, sha256, size_bytes,
          signing_authority, tenant_fingerprint, epk_filename, proidiom_compatible)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [tenant, body.semver, body.platform, body.supportedModelSeries, body.channel, body.sha256,
       body.sizeBytes, body.signingAuthority, body.tenantFingerprint, body.epkFilename, body.proidiomCompatible]
    );
    res.status(201).json({ id: row.id });
  });
}
