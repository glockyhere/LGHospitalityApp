import { Suspense } from "react";
import { listOtaCampaigns, listFirmwareArtifacts } from "../../lib/api";
import { CampaignTimeline } from "../../components/CampaignTimeline";
import { ArtifactPicker } from "../../components/ArtifactPicker";
import { RollbackRailroad } from "../../components/RollbackRailroad";

export default async function OtaPage({ searchParams }: { searchParams: { tenant?: string } }) {
  const tenant = searchParams.tenant;
  const campaigns = await listOtaCampaigns({ tenant, includeDraft: true });
  const artifacts = await listFirmwareArtifacts({ tenant, channel: "stable" });

  const inflight = campaigns.filter((c) => c.state === "rolling-forward" || c.state === "pinned");

  return (
    <div className="page page--ota">
      <header>
        <h1>Over-the-air rollouts</h1>
        <p>{inflight.length} campaign(s) in flight · {artifacts.length} firmware artifacts staged</p>
      </header>

      <section>
        <h2>Active campaigns</h2>
        <Suspense fallback={<p>resolving canary cohorts…</p>}>
          <CampaignTimeline campaigns={campaigns} />
        </Suspense>
      </section>

      <section>
        <h2>Stage a new rollout</h2>
        <ArtifactPicker artifacts={artifacts} />
      </section>

      <section>
        <h2>Rollback railroad</h2>
        <RollbackRailroad campaigns={inflight} />
      </section>
    </div>
  );
}
