import type { Express } from "express";
import type { Pool } from "pg";
import { randomBytes, createCipheriv } from "node:crypto";

export function mountProIdiomRoutes(app: Express, pg: Pool) {
  app.post("/v3/proidiom/:propertyId/rotate", async (req, res) => {
    const blockId = `pi_${randomBytes(8).toString("hex")}`;
    const rawKey = randomBytes(32);
    const wrapped = wrapKey(rawKey, process.env.PROIDIOM_KEK!);
    const retiresAt = new Date(Date.now() + 90 * 86_400_000).toISOString();

    await pg.query(
      `INSERT INTO proidiom_key_blocks (block_id, tenant, property_id, wrapped_key, retires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [blockId, req.body.tenant, req.params.propertyId, wrapped, retiresAt]
    );

    res.status(201).json({ blockId, retiresAt });
  });

  app.get("/v3/proidiom/active", async (req, res) => {
    const { rows } = await pg.query(
      `SELECT block_id, property_id, rotated_at, retires_at, wrapped_key
       FROM proidiom_key_blocks
       WHERE tenant = $1 AND retires_at > now()
       ORDER BY rotated_at DESC`,
      [req.query.tenant]
    );
    res.json(rows.map((r) => ({
      blockId: r.block_id,
      propertyId: r.property_id,
      rotatedAt: r.rotated_at,
      retiresAt: r.retires_at,
      wrappedKey: r.wrapped_key
    })));
  });

  app.get("/v3/proidiom/:propertyId/active", async (req, res) => {
    const { rows } = await pg.query(
      `SELECT block_id, rotated_at, retires_at, wrapped_key FROM proidiom_key_blocks
       WHERE property_id = $1 AND retires_at > now() ORDER BY rotated_at DESC LIMIT 1`,
      [req.params.propertyId]
    );
    res.json(rows[0] ?? null);
  });
}

function wrapKey(raw: Buffer, kekHex: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(kekHex, "hex"), iv);
  const enc = Buffer.concat([cipher.update(raw), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64url");
}
