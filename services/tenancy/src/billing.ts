import type { Pool } from "pg";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_KEY!, { apiVersion: "2024-06-20" });

const BRACKET_RATES: Record<string, { perDeviceHourMinor: number; baseFeeMinor: number }> = {
  starter:    { perDeviceHourMinor: 12,  baseFeeMinor: 49_00 },
  core:       { perDeviceHourMinor: 9,   baseFeeMinor: 199_00 },
  scale:      { perDeviceHourMinor: 6,   baseFeeMinor: 799_00 },
  enterprise: { perDeviceHourMinor: 4,   baseFeeMinor: 2_499_00 }
};

export async function computeInvoice(pg: Pool, slug: string, cycle: string) {
  const tenant = await tenantBySlug(pg, slug);
  const { startedAt, closesAt } = resolveCycleBounds(cycle);
  const rate = BRACKET_RATES[tenant.billing_bracket];
  if (!rate) throw new Error(`unknown bracket ${tenant.billing_bracket}`);

  const { rows: [{ device_hours }] } = await pg.query<{ device_hours: string }>(
    `SELECT COALESCE(SUM(device_hours), 0) AS device_hours
     FROM metered_events WHERE tenant = $1 AND ts >= $2 AND ts < $3`,
    [slug, startedAt, closesAt]
  );

  const units = Number(device_hours);
  const lines = [
    { code: "base", label: `${tenant.billing_bracket} base fee`, units: 1, rateMinorUnits: rate.baseFeeMinor, subtotalMinorUnits: rate.baseFeeMinor },
    { code: "device-hours", label: "Metered device-hours", units, rateMinorUnits: rate.perDeviceHourMinor, subtotalMinorUnits: Math.round(units * rate.perDeviceHourMinor) }
  ];
  const totalMinorUnits = lines.reduce((n, l) => n + l.subtotalMinorUnits, 0);

  return {
    label: cycle,
    startedAt,
    closesAt,
    currency: tenant.currency ?? "EUR",
    lines,
    totalMinorUnits
  };
}

export async function settleCycle(pg: Pool, slug: string, cycle: string) {
  const invoice = await computeInvoice(pg, slug, cycle);
  const tenant = await tenantBySlug(pg, slug);
  const stripeInvoice = await stripe.invoices.create({
    customer: tenant.stripe_customer_id,
    currency: invoice.currency.toLowerCase(),
    metadata: { slug, cycle, region: tenant.preferred_region }
  });
  await pg.query(
    `INSERT INTO settled_cycles (tenant, cycle, total_minor, stripe_invoice_id) VALUES ($1,$2,$3,$4)`,
    [slug, cycle, invoice.totalMinorUnits, stripeInvoice.id]
  );
  return { stripeInvoiceId: stripeInvoice.id, totalMinorUnits: invoice.totalMinorUnits };
}

async function tenantBySlug(pg: Pool, slug: string) {
  const { rows: [t] } = await pg.query(`SELECT * FROM tenants WHERE slug = $1`, [slug]);
  if (!t) throw new Error(`tenant ${slug} not found`);
  return t;
}

function resolveCycleBounds(cycle: string): { startedAt: string; closesAt: string } {
  if (cycle === "current") {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return { startedAt: start.toISOString(), closesAt: end.toISOString() };
  }
  const m = cycle.match(/^(\d{4})-(\d{2})$/);
  if (!m) throw new Error(`bad cycle ${cycle}`);
  const y = Number(m[1]), mo = Number(m[2]) - 1;
  return {
    startedAt: new Date(Date.UTC(y, mo, 1)).toISOString(),
    closesAt: new Date(Date.UTC(y, mo + 1, 1)).toISOString()
  };
}
