import type { Express } from "express";
import type { Pool } from "pg";
import { randomUUID } from "node:crypto";

export function mountSessionRoutes(app: Express, pg: Pool) {
  app.get("/v3/sessions", async (req, res) => {
    const tenant = req.query.tenant as string;
    const state = (req.query.state as string) ?? "any";
    const { rows } = await pg.query(
      `SELECT s.id, s.device_id, p.name AS property_name, s.state, s.assigned_operator
       FROM remote_sessions s JOIN devices d ON d.device_id = s.device_id
                              JOIN properties p ON p.id = d.property_id
       WHERE s.tenant = $1 AND ($2 = 'any' OR s.state = $2)
       ORDER BY s.created_at DESC LIMIT 200`,
      [tenant, state]
    );
    res.json(rows.map((r) => ({
      id: r.id,
      deviceId: r.device_id,
      propertyName: r.property_name,
      state: r.state,
      assignedOperator: r.assigned_operator
    })));
  });

  app.post("/v3/sessions/:id/attach", async (req, res) => {
    const operator = (req.headers["x-operator"] as string | undefined) ?? "unknown";
    const channelId = randomUUID();
    await pg.query(
      `UPDATE remote_sessions SET assigned_operator = $2, operator_channel_id = $3, attached_at = now()
       WHERE id = $1`,
      [req.params.id, operator, channelId]
    );
    res.json({ id: channelId });
  });
}
