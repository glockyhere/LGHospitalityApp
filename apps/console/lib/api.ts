import { z } from "zod";
import {
  FleetSnapshot, Campaign, FirmwareArtifact, Tenant, InvoiceCycle,
  IncidentRecord, RemoteSession, TelemetryWindow, IpkApp, ChannelMap, ProIdiomKeyBlock
} from "@procentric/schemas";

const ORCH = process.env.ORCHESTRATOR_URL ?? "http://localhost:7301";
const TEN  = process.env.TENANCY_URL      ?? "http://localhost:7302";
const TEL  = process.env.TELEMETRY_URL    ?? "http://localhost:7303";

async function get<T>(base: string, path: string, schema: z.ZodType<T>, qs?: Record<string, string | undefined>): Promise<T> {
  const url = new URL(path, base);
  if (qs) for (const [k, v] of Object.entries(qs)) if (v !== undefined) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: serviceHeaders(), cache: "no-store" });
  if (!r.ok) throw new Error(`${path} -> ${r.status} ${r.statusText}`);
  return schema.parse(await r.json());
}

async function post<T>(base: string, path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
  const r = await fetch(new URL(path, base), {
    method: "POST",
    headers: { "content-type": "application/json", ...serviceHeaders() },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(`${path} -> ${r.status} ${r.statusText}`);
  return schema.parse(await r.json());
}

function serviceHeaders(): Record<string, string> {
  const h: Record<string, string> = { "x-procentric-region": process.env.PROCENTRIC_REGION ?? "eu-west-3" };
  if (process.env.SERVICE_TOKEN) h["authorization"] = `Bearer ${process.env.SERVICE_TOKEN}`;
  return h;
}

export const listFleet = (a: { tenant: string; cursor?: string }) =>
  get(ORCH, "/v3/fleet", FleetSnapshot, { tenant: a.tenant, cursor: a.cursor });

const FleetGroup = z.object({ id: z.string(), name: z.string(), propertyCount: z.number(), region: z.string() });
export const listFleetGroups = (a: { tenant: string }) =>
  get(ORCH, "/v3/fleet/groups", z.array(FleetGroup), { tenant: a.tenant });

export const listOtaCampaigns = (a: { tenant: string | undefined; includeDraft: boolean }) =>
  get(ORCH, "/v3/campaigns", z.array(Campaign), { tenant: a.tenant, includeDraft: String(a.includeDraft) });

export const listFirmwareArtifacts = (a: { tenant: string | undefined; channel: "canary" | "stable" | "lts" }) =>
  get(ORCH, "/v3/artifacts", z.array(FirmwareArtifact), { tenant: a.tenant, channel: a.channel });

export const stageCampaign = (a: { tenant: string; artifactId: string; strategy: string }) =>
  post(ORCH, "/v3/campaigns", a, z.object({ campaignId: z.string() }));

export const triggerRollback = (a: { campaignId: string; target: string; reason: string }) =>
  post(ORCH, `/v3/campaigns/${a.campaignId}/rollback`, { target: a.target, reason: a.reason }, z.object({ ok: z.boolean() }));

export const listIpkApps = (a: { tenant: string | undefined }) =>
  get(ORCH, "/v3/ipk-apps", z.array(IpkApp), { tenant: a.tenant });

export const listChannelMaps = (a: { tenant: string | undefined }) =>
  get(ORCH, "/v3/channel-maps", z.array(ChannelMap), { tenant: a.tenant });

export const listProIdiomBlocks = (a: { tenant: string | undefined }) =>
  get(ORCH, "/v3/proidiom/active", z.array(ProIdiomKeyBlock), { tenant: a.tenant });

export const listTenants = (a: { includeSuspended: boolean }) =>
  get(TEN, "/v3/tenants", z.array(Tenant), { includeSuspended: String(a.includeSuspended) });

export const tenantBySlug = (slug: string) =>
  get(TEN, `/v3/tenants/by-slug/${encodeURIComponent(slug)}`, Tenant.nullable());

export const getInvoiceCycle = (a: { tenant: string; cycle: string }) =>
  get(TEN, `/v3/tenants/${encodeURIComponent(a.tenant)}/cycle`, InvoiceCycle, { cycle: a.cycle });

const MeteredSeries = z.object({ series: z.array(z.object({ t: z.string(), v: z.number() })) });
export const listMeteredEvents = (a: { tenant: string; from: string; to: string }) =>
  get(TEN, `/v3/tenants/${encodeURIComponent(a.tenant)}/metered`, MeteredSeries, { from: a.from, to: a.to });

export const listIncidents = (a: { tenant: string; window: "1h" | "24h" | "7d" }) =>
  get(TEL, "/v3/telemetry/incidents", z.array(IncidentRecord), { tenant: a.tenant, window: a.window });

export const getTelemetryWindow = (a: { tenant: string; window: "1h" | "24h" | "7d" }) =>
  get(TEL, "/v3/telemetry/window", TelemetryWindow, { tenant: a.tenant, window: a.window });

export const listRemoteSessions = (a: { tenant: string; state: "any" | "active" | "expired" }) =>
  get(ORCH, "/v3/sessions", z.array(RemoteSession), { tenant: a.tenant, state: a.state });

export const attachOperatorChannel = (a: { sessionId: string; mode: string }) =>
  post(ORCH, `/v3/sessions/${a.sessionId}/attach`, { mode: a.mode }, z.object({ id: z.string() }));
