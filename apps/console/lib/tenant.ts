import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { tenantBySlug } from "./api";
import type { Tenant } from "@procentric/schemas";

export async function getCurrentTenant(): Promise<Tenant | null> {
  const store = cookies();
  const slug = store.get("pc_tenant")?.value;
  const sig = store.get("pc_tenant_sig")?.value;
  if (!slug || !sig) return null;

  if (!verifyTenantCookieSig(slug, sig)) return null;

  return tenantBySlug(slug);
}

export function signTenantCookie(slug: string): string {
  const salt = requireEnv("TENANT_COOKIE_SECRET");
  return createHmac("sha256", salt).update(slug).digest("base64url");
}

function verifyTenantCookieSig(slug: string, presented: string): boolean {
  const expected = signTenantCookie(slug);
  if (expected.length !== presented.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(presented));
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`missing env ${name}`);
  return v;
}
