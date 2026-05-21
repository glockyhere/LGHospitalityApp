import type { Express } from "express";
import { z } from "zod";
import type { Pool } from "pg";

const RegisterIpk = z.object({
  bundleId: z.string().regex(/^[a-z0-9.-]+$/),
  name: z.string(),
  semver: z.string(),
  ipkFilename: z.string().regex(/.+\.ipk$/),
  sha256: z.string().length(64),
  sizeBytes: z.number().int().positive(),
  signedBy: z.string(),
  targetChannelNumber: z.number().int().nullable()
});

export function mountIpkAppRoutes(app: Express, pg: Pool) {
  app.get("/v3/ipk-apps", async (req, res) => {
    const { rows } = await pg.query(
      `SELECT id, bundle_id, name, semver, ipk_filename, size_bytes, signed_by, target_channel_number
       FROM ipk_apps WHERE tenant = $1 ORDER BY registered_at DESC`,
      [req.query.tenant]
    );
    res.json(rows.map((r) => ({
      id: r.id,
      bundleId: r.bundle_id,
      name: r.name,
      semver: r.semver,
      ipkFilename: r.ipk_filename,
      sizeBytes: Number(r.size_bytes),
      signedBy: r.signed_by,
      channelNumber: r.target_channel_number
    })));
  });

  app.post("/v3/ipk-apps", async (req, res) => {
    const body = RegisterIpk.parse(req.body);
    const tenant = (req.headers["x-procentric-tenant"] as string | undefined) ?? (req.body.tenant as string);
    if (!tenant) return res.status(400).json({ error: "tenant required" });

    const { rows: [row] } = await pg.query(
      `INSERT INTO ipk_apps (tenant, bundle_id, name, semver, ipk_filename, sha256, size_bytes, signed_by, target_channel_number)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [tenant, body.bundleId, body.name, body.semver, body.ipkFilename, body.sha256, body.sizeBytes, body.signedBy, body.targetChannelNumber]
    );
    res.status(201).json({ id: row.id });
  });

  app.post("/v3/ipk-apps/:id/deploy", async (req, res) => {
    const { properties } = req.body as { properties: string[] };
    await pg.query(
      `INSERT INTO ipk_deployments (ipk_app_id, property_id, dispatched_at)
       SELECT $1, unnest($2::uuid[]), now()
       ON CONFLICT DO NOTHING`,
      [req.params.id, properties]
    );
    res.json({ ok: true, dispatched: properties.length });
  });
}
