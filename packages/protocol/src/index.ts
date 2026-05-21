import { decode, encode } from "cbor-x";
import { createHmac, timingSafeEqual } from "node:crypto";

export type WireFrameKind =
  | "telemetry"
  | "campaign-progress"
  | "channel-map-push"
  | "ipk-app-deploy"
  | "proidiom-key-rotate"
  | "si-handshake"
  | "remote-session-bridge"
  | "operator-event";

export interface BaseFrame {
  kind: WireFrameKind;
  tenant: string;
  ts: string;
  tenantFingerprint: string;
}

export interface TelemetryEvent {
  deviceId: string;
  ts: string;
  lane: "boot" | "channel" | "firmware" | "remote" | "proidiom" | "si";
  kind: "boot" | "channel" | "firmware" | "remote" | "proidiom" | "si";
  errorRate?: number;
  payload?: Record<string, unknown>;
}

export interface TelemetryFrame extends BaseFrame {
  kind: "telemetry";
  events: TelemetryEvent[];
}

export interface CampaignProgressFrame extends BaseFrame {
  kind: "campaign-progress";
  campaignId: string;
  cohort: string;
  applied: number;
  errors: number;
}

export interface ChannelMapPushFrame extends BaseFrame {
  kind: "channel-map-push";
  propertyId: string;
  channelMapId: string;
  ftgConfigSha256: string;
}

export interface IpkAppDeployFrame extends BaseFrame {
  kind: "ipk-app-deploy";
  ipkId: string;
  semver: string;
  targetChannelNumber: number | null;
}

export interface ProIdiomKeyRotateFrame extends BaseFrame {
  kind: "proidiom-key-rotate";
  propertyId: string;
  blockId: string;
  wrappedKey: string;
}

export interface SiHandshakeFrame extends BaseFrame {
  kind: "si-handshake";
  propertyId: string;
  proCentricMode: "direct" | "smart" | "stay";
  siAppVersion: string;
}

export type WireFrame =
  | TelemetryFrame
  | CampaignProgressFrame
  | ChannelMapPushFrame
  | IpkAppDeployFrame
  | ProIdiomKeyRotateFrame
  | SiHandshakeFrame;

export function encodeWireFrame(frame: WireFrame | unknown): Uint8Array {
  return encode(frame);
}

export function decodeWireFrame(buf: ArrayBuffer | Buffer | Uint8Array): WireFrame {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf as ArrayBuffer);
  return decode(bytes) as WireFrame;
}

export function deriveCachePartition(args: { tenant: string; semver: string; platform: string }): string {
  const seed = `${args.tenant}|${args.semver}|${args.platform}`;
  let h = 0x9e3779b9;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
  }
  return `p${(h >>> 0).toString(36)}`;
}

export async function verifySignedArtifactRequest(args: {
  tenant: string;
  semver: string;
  platform: string;
  signature: string;
  key: string;
}): Promise<boolean> {
  const body = `${args.tenant}\n${args.semver}\n${args.platform}`;
  const expected = createHmac("sha256", args.key).update(body).digest("base64url");
  if (expected.length !== args.signature.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(args.signature));
}
