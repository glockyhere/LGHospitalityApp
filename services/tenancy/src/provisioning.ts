import type { Pool } from "pg";
import Stripe from "stripe";
import { randomBytes, createHash } from "node:crypto";

const stripe = new Stripe(process.env.STRIPE_KEY!, { apiVersion: "2024-06-20" });

export async function provisionTenant(pg: Pool, body: {
  slug: string;
  name: string;
  billingBracket: "starter" | "core" | "scale" | "enterprise";
  preferredRegion: string;
  primaryContactEmail: string;
}) {
  const fingerprint = tenantFingerprint(body.slug);
  const customer = await stripe.customers.create({
    email: body.primaryContactEmail,
    name: body.name,
    metadata: { slug: body.slug, fingerprint }
  });

  const { rows: [row] } = await pg.query(
    `INSERT INTO tenants (slug, name, state, billing_bracket, preferred_region, tenant_fingerprint, stripe_customer_id)
     VALUES ($1, $2, 'active', $3, $4, $5, $6)
     RETURNING id, slug, name, state, billing_bracket, property_count, device_count, preferred_region, tenant_fingerprint`,
    [body.slug, body.name, body.billingBracket, body.preferredRegion, fingerprint, customer.id]
  );

  await pg.query(
    `INSERT INTO ota_policy (tenant) VALUES ($1) ON CONFLICT DO NOTHING`,
    [body.slug]
  );

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    state: row.state,
    billingBracket: row.billing_bracket,
    propertyCount: row.property_count,
    deviceCount: row.device_count,
    preferredRegion: row.preferred_region,
    tenantFingerprint: row.tenant_fingerprint
  };
}

export async function suspendTenant(pg: Pool, slug: string, reason: string) {
  await pg.query(
    `UPDATE tenants SET state='suspended', suspended_at=now(), suspended_reason=$2 WHERE slug=$1`,
    [slug, reason]
  );
}

function tenantFingerprint(slug: string): string {
  const salt = process.env.TENANT_FINGERPRINT_SALT ?? "default-salt";
  const h = createHash("sha256").update(`${slug}:${salt}:${randomBytes(8).toString("hex")}`).digest("base64url");
  return `tnt_${h.slice(0, 22)}`;
}
