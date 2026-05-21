import express from "express";
import { Pool } from "pg";
import { z } from "zod";
import { computeInvoice, settleCycle } from "./billing";
import { provisionTenant, suspendTenant } from "./provisioning";
import pino from "pino";

const log = pino({ name: "tenancy" });
const pg = new Pool({ connectionString: process.env.PG_DSN });

const app = express();
app.use(express.json());

app.get("/v3/tenants", async (req, res) => {
  const { rows } = await pg.query(
    `SELECT id, slug, name, state, billing_bracket, property_count, device_count, preferred_region, tenant_fingerprint
     FROM tenants WHERE ($1 = true OR state != 'suspended') ORDER BY name`,
    [req.query.includeSuspended === "true"]
  );
  res.json(rows.map(toTenantDto));
});

app.get("/v3/tenants/by-slug/:slug", async (req, res) => {
  const { rows } = await pg.query(
    `SELECT id, slug, name, state, billing_bracket, property_count, device_count, preferred_region, tenant_fingerprint
     FROM tenants WHERE slug = $1`,
    [req.params.slug]
  );
  res.json(rows[0] ? toTenantDto(rows[0]) : null);
});

function toTenantDto(r: any) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    state: r.state,
    billingBracket: r.billing_bracket,
    propertyCount: r.property_count,
    deviceCount: r.device_count,
    preferredRegion: r.preferred_region,
    tenantFingerprint: r.tenant_fingerprint
  };
}

const ProvisionBody = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
  name: z.string().min(1),
  billingBracket: z.enum(["starter", "core", "scale", "enterprise"]),
  preferredRegion: z.enum(["eu-west-3", "eu-central-1", "us-east-1", "ap-southeast-1"]),
  primaryContactEmail: z.string().email()
});

app.post("/v3/tenants", async (req, res) => {
  const body = ProvisionBody.parse(req.body);
  const tenant = await provisionTenant(pg, body);
  res.status(201).json(tenant);
});

app.post("/v3/tenants/:slug/suspend", async (req, res) => {
  await suspendTenant(pg, req.params.slug, req.body.reason);
  res.json({ ok: true });
});

app.get("/v3/tenants/:slug/cycle", async (req, res) => {
  const cycle = await computeInvoice(pg, req.params.slug, (req.query.cycle as string) ?? "current");
  res.json(cycle);
});

app.post("/v3/tenants/:slug/cycle/:cycle/settle", async (req, res) => {
  const out = await settleCycle(pg, req.params.slug, req.params.cycle);
  res.json(out);
});

app.get("/v3/tenants/:slug/metered", async (req, res) => {
  const { from, to } = req.query as { from: string; to: string };
  const { rows } = await pg.query<{ t: string; v: string }>(
    `SELECT date_trunc('hour', ts) AS t, SUM(device_hours)::text AS v
     FROM metered_events WHERE tenant = $1 AND ts >= $2 AND ts < $3
     GROUP BY 1 ORDER BY 1`,
    [req.params.slug, from, to]
  );
  res.json({ series: rows.map((r) => ({ t: r.t, v: Number(r.v) })) });
});

app.listen(Number(process.env.PORT ?? 7302), () => log.info("tenancy listening"));
