import { z } from "zod";

export const ProCentricPlatform = z.enum([
  "procentric-smart-v2",
  "procentric-smart-v3",
  "procentric-stay-v1",
  "procentric-stay-v2",
  "webos-signage-3.2",
  "webos-signage-4.1",
  "webos-hospitality-6.0",
  "webos-hospitality-22"
]);
export type ProCentricPlatform = z.infer<typeof ProCentricPlatform>;

export const LgModelSeries = z.enum([
  "UT577H", "UU670H", "US670H", "UT570H", "LT570H", "LT662M", "LT663M",
  "UT662H", "UT663H", "UT665H", "UR770H", "UM670H", "UM662H",
  "LSCB", "LSAB", "LSAC", "LAA"
]);
export type LgModelSeries = z.infer<typeof LgModelSeries>;

export const DeviceStatus = z.enum(["online", "stale", "offline", "quarantined", "rma"]);
export const OtaChannel = z.enum(["canary", "stable", "lts"]);
export const ProvisioningMode = z.enum(["ez-manager", "ccms", "ftg", "manual-epk", "si-pull"]);

export const FirmwareArtifact = z.object({
  id: z.string().uuid(),
  semver: z.string(),
  platform: ProCentricPlatform,
  supportedModelSeries: z.array(LgModelSeries),
  channel: OtaChannel,
  sha256: z.string().length(64),
  sizeBytes: z.number().int().positive(),
  signingAuthority: z.string(),
  proidiomCompatible: z.boolean(),
  epkFilename: z.string().regex(/^[A-Za-z0-9._-]+\.epk$/),
  registeredAt: z.string()
});
export type FirmwareArtifact = z.infer<typeof FirmwareArtifact>;

export const Cohort = z.object({
  name: z.string(),
  targetCount: z.number().int().nonnegative(),
  appliedCount: z.number().int().nonnegative(),
  errorCount: z.number().int().nonnegative(),
  promotedAt: z.string().nullable()
});

export const Campaign = z.object({
  id: z.string().uuid(),
  tenant: z.string(),
  label: z.string(),
  state: z.enum(["draft", "rolling-forward", "pinned", "halted", "rolling-back", "completed"]),
  artifact: FirmwareArtifact,
  previousArtifact: FirmwareArtifact.nullable().optional(),
  strategy: z.enum(["canary-1pct", "canary-5pct", "rolling-25pct", "blast"]),
  cohorts: z.array(Cohort),
  startedAt: z.string()
});
export type Campaign = z.infer<typeof Campaign>;

export const Property = z.object({
  id: z.string(),
  name: z.string(),
  pmsRef: z.string().nullable(),
  roomCount: z.number().int().nonnegative(),
  siServerHost: z.string().nullable(),
  proidiomMode: z.enum(["b-lan", "ip-only", "hybrid"]),
  ftgEnabled: z.boolean(),
  countryCode: z.string().length(2),
  rfChannelMapId: z.string().nullable()
});

export const Device = z.object({
  deviceId: z.string(),
  serialNumber: z.string(),
  modelSeries: LgModelSeries,
  platform: ProCentricPlatform,
  firmwareSemver: z.string(),
  channel: OtaChannel,
  property: z.object({ id: z.string(), name: z.string() }),
  roomNumber: z.string().nullable(),
  status: DeviceStatus,
  lastSeenAt: z.string(),
  lgRtuCode: z.string().nullable(),
  pairedRemoteId: z.string().nullable()
});

export const FleetSnapshot = z.object({
  totalDevices: z.number().int().nonnegative(),
  rows: z.array(z.object({
    deviceId: z.string(),
    propertyName: z.string(),
    modelSeries: LgModelSeries,
    firmwareSemver: z.string(),
    channel: OtaChannel,
    lastSeenAt: z.string(),
    status: DeviceStatus
  })),
  geo: z.array(z.object({ lat: z.number(), lng: z.number(), n: z.number() })),
  nextCursor: z.string().optional()
});
export type FleetSnapshot = z.infer<typeof FleetSnapshot>;

export const Tenant = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  state: z.enum(["active", "trial", "suspended", "churned"]),
  billingBracket: z.enum(["starter", "core", "scale", "enterprise"]),
  propertyCount: z.number().int().nonnegative(),
  deviceCount: z.number().int().nonnegative(),
  preferredRegion: z.string(),
  tenantFingerprint: z.string()
});
export type Tenant = z.infer<typeof Tenant>;

export const InvoiceCycle = z.object({
  label: z.string(),
  startedAt: z.string(),
  closesAt: z.string(),
  currency: z.string().length(3),
  lines: z.array(z.object({
    code: z.string(),
    label: z.string(),
    units: z.number(),
    rateMinorUnits: z.number(),
    subtotalMinorUnits: z.number()
  })),
  totalMinorUnits: z.number()
});
export type InvoiceCycle = z.infer<typeof InvoiceCycle>;

export const IncidentRecord = z.object({
  id: z.string().uuid(),
  severity: z.enum(["P1", "P2", "P3", "P4"]),
  summary: z.string(),
  affectedDeviceCount: z.number().int().nonnegative(),
  openedAt: z.string()
});
export type IncidentRecord = z.infer<typeof IncidentRecord>;

export const TelemetryWindow = z.object({
  lanes: z.array(z.object({
    name: z.string(),
    buckets: z.array(z.object({ startedAt: z.string(), errorRate: z.number() }))
  }))
});
export type TelemetryWindow = z.infer<typeof TelemetryWindow>;

export const RemoteSession = z.object({
  id: z.string().uuid(),
  deviceId: z.string(),
  propertyName: z.string(),
  state: z.enum(["active", "expired", "pending-consent"]),
  assignedOperator: z.string().nullable()
});
export type RemoteSession = z.infer<typeof RemoteSession>;

export const IpkApp = z.object({
  id: z.string(),
  name: z.string(),
  bundleId: z.string(),
  semver: z.string(),
  sizeBytes: z.number().int().positive(),
  ipkFilename: z.string().regex(/.*\.ipk$/),
  signedBy: z.string(),
  channelNumber: z.number().int().nullable()
});

export const ProIdiomKeyBlock = z.object({
  blockId: z.string(),
  propertyId: z.string(),
  rotatedAt: z.string(),
  retiresAt: z.string(),
  wrappedKey: z.string()
});

export const ChannelMap = z.object({
  id: z.string(),
  name: z.string(),
  countryCode: z.string().length(2),
  rfEntries: z.array(z.object({ channel: z.number(), name: z.string(), frequency: z.number(), modulation: z.enum(["8VSB","QAM256","DVB-T","DVB-T2","ATV"]) })),
  ipEntries: z.array(z.object({ slot: z.number(), name: z.string(), url: z.string() })),
  defaultRfFirstSlot: z.number().int().nullable()
});

export const SiServerHandshake = z.object({
  propertyId: z.string(),
  siAppVersion: z.string(),
  proCentricMode: z.enum(["direct", "smart", "stay"]),
  pulledAt: z.string(),
  signedAck: z.string()
});
