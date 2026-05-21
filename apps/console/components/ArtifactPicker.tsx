"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FirmwareArtifact } from "@procentric/schemas";
import { stageCampaign } from "../lib/api";
import { useTenant } from "../lib/tenant-context";

type Strategy = "canary-1pct" | "canary-5pct" | "rolling-25pct" | "blast";

export function ArtifactPicker({ artifacts }: { artifacts: FirmwareArtifact[] }) {
  const tenant = useTenant();
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<Strategy>("canary-5pct");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!picked || !tenant) return;
    setPending(true);
    setError(null);
    try {
      await stageCampaign({ tenant: tenant.slug, artifactId: picked, strategy });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed to stage campaign");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="artifact-picker">
      <ul>
        {artifacts.map((a) => (
          <li key={a.id} aria-selected={picked === a.id} onClick={() => setPicked(a.id)}>
            <code>{a.semver}</code>
            <span>{a.platform}</span>
            <span>{a.epkFilename}</span>
            <span>{a.sizeBytes.toLocaleString()} bytes</span>
            <span>signed by {a.signingAuthority}</span>
            <span>{a.channel}</span>
          </li>
        ))}
      </ul>
      <div className="artifact-picker__strategy">
        <label>
          <span>Strategy</span>
          <select value={strategy} onChange={(e) => setStrategy(e.target.value as Strategy)}>
            <option value="canary-1pct">1% canary, 60m soak</option>
            <option value="canary-5pct">5% canary, 30m soak</option>
            <option value="rolling-25pct">25% rolling, 15m soak</option>
            <option value="blast">Blast — no soak (breakglass)</option>
          </select>
        </label>
        <button disabled={!picked || !tenant || pending} onClick={submit}>
          {pending ? "staging…" : "Stage campaign"}
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
