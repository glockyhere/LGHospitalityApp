"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Campaign } from "@procentric/schemas";
import { triggerRollback } from "../lib/api";

export function RollbackRailroad({ campaigns }: { campaigns: Campaign[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rollback = async (c: Campaign) => {
    if (!c.previousArtifact) return;
    if (!confirm(`Roll back "${c.label}"? Affected devices will revert to ${c.previousArtifact.semver}.`)) return;
    setBusy(c.id);
    setError(null);
    try {
      await triggerRollback({ campaignId: c.id, target: c.previousArtifact.id, reason: "operator-initiated" });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "rollback failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <table className="railroad">
        <thead><tr><th>Campaign</th><th>From</th><th>To (rollback)</th><th>Devices</th><th></th></tr></thead>
        <tbody>
          {campaigns.map((c) => (
            <tr key={c.id}>
              <td>{c.label}</td>
              <td>{c.artifact.semver}</td>
              <td>{c.previousArtifact?.semver ?? "—"}</td>
              <td>{c.cohorts.reduce((n, x) => n + x.appliedCount, 0).toLocaleString()}</td>
              <td>
                <button disabled={!c.previousArtifact || busy === c.id} onClick={() => rollback(c)}>
                  {busy === c.id ? "rolling back…" : "Rollback"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
