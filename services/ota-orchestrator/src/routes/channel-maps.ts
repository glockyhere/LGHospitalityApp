import type { Express } from "express";
import { z } from "zod";
import type { Pool } from "pg";
import { createHash } from "node:crypto";
import { buildFtgXml } from "../ftg";

const ChannelMapBody = z.object({
  name: z.string(),
  countryCode: z.string().length(2),
  rfEntries: z.array(z.object({
    channel: z.number().int(),
    name: z.string(),
    frequency: z.number(),
    modulation: z.enum(["8VSB", "QAM256", "DVB-T", "DVB-T2", "ATV"])
  })),
  ipEntries: z.array(z.object({ slot: z.number(), name: z.string(), url: z.string().url() })),
  defaultRfFirstSlot: z.number().int().nullable()
});

export function mountChannelMapRoutes(app: Express, pg: Pool) {
  app.get("/v3/channel-maps", async (req, res) => {
    const { rows } = await pg.query(
      `SELECT id, name, country_code, rf_entries, ip_entries, default_rf_first_slot, ftg_xml_sha256, updated_at
       FROM channel_maps WHERE tenant = $1 ORDER BY updated_at DESC`,
      [req.query.tenant]
    );
    res.json(rows.map((r) => ({
      id: r.id,
      name: r.name,
      countryCode: r.country_code,
      rfEntries: r.rf_entries,
      ipEntries: r.ip_entries,
      defaultRfFirstSlot: r.default_rf_first_slot
    })));
  });

  app.post("/v3/channel-maps", async (req, res) => {
    const body = ChannelMapBody.parse(req.body);
    const ftgXml = buildFtgXml(body);
    const ftgSha = createHash("sha256").update(ftgXml).digest("hex");

    const { rows: [row] } = await pg.query(
      `INSERT INTO channel_maps (tenant, name, country_code, rf_entries, ip_entries, default_rf_first_slot, ftg_xml_sha256)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [req.body.tenant, body.name, body.countryCode, JSON.stringify(body.rfEntries), JSON.stringify(body.ipEntries), body.defaultRfFirstSlot, ftgSha]
    );
    res.status(201).json({ id: row.id, ftgXmlSha256: ftgSha });
  });

  app.post("/v3/channel-maps/:id/push", async (req, res) => {
    const { propertyIds } = req.body as { propertyIds: string[] };
    await pg.query(
      `UPDATE properties SET rf_channel_map_id = $1 WHERE id = ANY($2::uuid[])`,
      [req.params.id, propertyIds]
    );
    res.json({ ok: true, pushed: propertyIds.length });
  });
}
