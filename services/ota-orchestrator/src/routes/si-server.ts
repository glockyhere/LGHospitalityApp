import type { Express } from "express";
import { z } from "zod";
import type { Pool } from "pg";
import { createSign } from "node:crypto";

const HandshakeBody = z.object({
  propertyId: z.string().uuid(),
  siAppVersion: z.string(),
  proCentricMode: z.enum(["direct", "smart", "stay"]),
  pullToken: z.string()
});

export function mountSiServerRoutes(app: Express, pg: Pool) {
  app.post("/v3/si/handshake", async (req, res) => {
    const body = HandshakeBody.parse(req.body);

    const { rows: [prop] } = await pg.query(
      `SELECT id, ez_manager_seed FROM properties WHERE id = $1 AND ez_manager_seed = $2`,
      [body.propertyId, body.pullToken]
    );
    if (!prop) return res.status(403).json({ error: "invalid ez-manager seed" });

    const ack = signAck(body);

    await pg.query(
      `INSERT INTO si_handshakes (property_id, si_app_version, procentric_mode, signed_ack)
       VALUES ($1, $2, $3, $4)`,
      [body.propertyId, body.siAppVersion, body.proCentricMode, ack]
    );

    res.json({
      signedAck: ack,
      ccmsEndpoint: process.env.CCMS_ENDPOINT,
      proidiomBootstrapUrl: `${process.env.EDGE_BASE}/v3/proidiom/${body.propertyId}/active`
    });
  });
}

function signAck(payload: unknown): string {
  const signer = createSign("RSA-SHA256");
  signer.update(JSON.stringify(payload));
  return signer.sign(process.env.SI_SIGNING_KEY_PEM!, "base64");
}
