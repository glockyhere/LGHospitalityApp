import { Router } from "itty-router";
import { verifySignedArtifactRequest, deriveCachePartition } from "@procentric/protocol";

export interface Env {
  EPK_BUCKET: R2Bucket;
  IPK_BUCKET: R2Bucket;
  FTG_BUCKET: R2Bucket;
  CAMPAIGN_PINS: KVNamespace;
  PROIDIOM_BLOCKS: KVNamespace;
  SI_HANDSHAKE_ROUTER: DurableObjectNamespace;
  ARTIFACT_SIGNING_KEY: string;
}

const router = Router();

router.get("/v3/epk/:semver/:platform", async (req, env: Env) => {
  const { semver, platform } = req.params;
  const tenant = req.headers.get("x-procentric-tenant");
  const sig = req.headers.get("x-procentric-sig");
  if (!tenant || !sig) return new Response("missing tenancy headers", { status: 400 });

  const ok = await verifySignedArtifactRequest({
    tenant, semver, platform, signature: sig, key: env.ARTIFACT_SIGNING_KEY
  });
  if (!ok) return new Response("invalid signature", { status: 403 });

  const partition = deriveCachePartition({ tenant, semver, platform });
  const obj = await env.EPK_BUCKET.get(`${partition}/${semver}/${platform}.epk`);
  if (!obj) return new Response("epk not found", { status: 404 });

  return new Response(obj.body, {
    headers: {
      "content-type": "application/x-lg-epk",
      "etag": obj.httpEtag,
      "cache-control": "public, max-age=31536000, immutable",
      "x-procentric-partition": partition,
      "x-procentric-platform": platform
    }
  });
});

router.get("/v3/ipk/:bundleId/:semver", async (req, env: Env) => {
  const { bundleId, semver } = req.params;
  const obj = await env.IPK_BUCKET.get(`${bundleId}/${semver}.ipk`);
  if (!obj) return new Response("ipk not found", { status: 404 });
  return new Response(obj.body, {
    headers: { "content-type": "application/x-lg-ipk", "etag": obj.httpEtag }
  });
});

router.get("/v3/ftg/:channelMapId.xml", async (req, env: Env) => {
  const obj = await env.FTG_BUCKET.get(`${req.params.channelMapId}/TLLConfig.xml`);
  if (!obj) return new Response("ftg xml not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": "application/xml" } });
});

router.get("/v3/proidiom/:propertyId/active", async (req, env: Env) => {
  const block = await env.PROIDIOM_BLOCKS.get(`property:${req.params.propertyId}`, "json");
  if (!block) return new Response("no active block", { status: 404 });
  return Response.json(block);
});

router.get("/v3/campaign/pin/:deviceId", async (req, env: Env) => {
  const pin = await env.CAMPAIGN_PINS.get(`device:${req.params.deviceId}`, "json");
  return Response.json({ pin });
});

router.post("/v3/si/handshake/:propertyId/socket", async (req, env: Env) => {
  const id = env.SI_HANDSHAKE_ROUTER.idFromName(req.params.propertyId);
  return env.SI_HANDSHAKE_ROUTER.get(id).fetch(req);
});

router.all("*", () => new Response("not found", { status: 404 }));

export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => router.handle(req, env, ctx)
};

export { ChannelRouter } from "./channel-router";
