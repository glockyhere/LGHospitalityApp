import type { Express } from "express";
import type { Pool } from "pg";

export function mountFleetRoutes(app: Express, pg: Pool) {
  app.get("/v3/fleet", async (req, res) => {
    const tenant = req.query.tenant as string;
    const cursor = req.query.cursor as string | undefined;
    const limit = 100;

    const { rows } = await pg.query(
      `SELECT d.device_id, p.name AS property_name, d.model_series, d.firmware_semver, d.channel, d.last_seen_at, d.status
       FROM devices d JOIN properties p ON p.id = d.property_id
       WHERE d.tenant = $1 AND ($2::text IS NULL OR d.device_id > $2)
       ORDER BY d.device_id LIMIT $3`,
      [tenant, cursor ?? null, limit]
    );

    const { rows: [totals] } = await pg.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM devices WHERE tenant = $1`,
      [tenant]
    );

    const { rows: geo } = await pg.query(
      `SELECT p.lat, p.lng, COUNT(d.device_id)::int AS n
       FROM properties p LEFT JOIN devices d ON d.property_id = p.id
       WHERE p.tenant = $1 AND p.lat IS NOT NULL AND p.lng IS NOT NULL
       GROUP BY p.lat, p.lng`,
      [tenant]
    );

    res.json({
      totalDevices: Number(totals.count),
      rows: rows.map((r) => ({
        deviceId: r.device_id,
        propertyName: r.property_name,
        modelSeries: r.model_series,
        firmwareSemver: r.firmware_semver,
        channel: r.channel,
        lastSeenAt: r.last_seen_at,
        status: r.status
      })),
      geo,
      nextCursor: rows.length === limit ? rows[rows.length - 1]!.device_id : undefined
    });
  });

  app.get("/v3/fleet/groups", async (req, res) => {
    const { rows } = await pg.query(
      `SELECT g.id, g.name, COUNT(p.id)::int AS property_count, g.region
       FROM property_groups g LEFT JOIN properties p ON p.group_id = g.id
       WHERE g.tenant = $1
       GROUP BY g.id, g.name, g.region
       ORDER BY g.name`,
      [req.query.tenant]
    );
    res.json(rows.map((r) => ({
      id: r.id,
      name: r.name,
      propertyCount: r.property_count,
      region: r.region
    })));
  });
}
