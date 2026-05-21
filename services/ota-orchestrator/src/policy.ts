import type { Pool } from "pg";
import type { CampaignJob } from "./queue";

export type RolloutPolicy = {
  gate(job: CampaignJob): Promise<{ ok: true } | { ok: false; reason: string }>;
  reload(): Promise<void>;
};

export async function loadRolloutPolicy(pg: Pool): Promise<RolloutPolicy> {
  let rules = await fetchRules(pg);

  return {
    async gate(job) {
      const r = rules.find((x) => x.tenant === job.tenant) ?? rules.find((x) => x.tenant === "*")!;
      if (!r) return { ok: false, reason: "no policy for tenant" };

      if (insideBlackout(r.blackoutWindows)) return { ok: false, reason: "blackout window" };
      if (job.deviceIds.length > r.maxBlastRadius) return { ok: false, reason: "blast radius exceeded" };
      if (!r.permittedChannels.includes(job.cohort)) return { ok: false, reason: "cohort not permitted on this channel" };

      return { ok: true };
    },
    async reload() { rules = await fetchRules(pg); }
  };
}

async function fetchRules(pg: Pool) {
  const { rows } = await pg.query<{
    tenant: string;
    blackout_windows: Array<{ from: string; to: string }>;
    max_blast_radius: number;
    permitted_channels: string[];
  }>(`SELECT tenant, blackout_windows, max_blast_radius, permitted_channels FROM ota_policy`);
  return rows.map((r) => ({
    tenant: r.tenant,
    blackoutWindows: r.blackout_windows,
    maxBlastRadius: r.max_blast_radius,
    permittedChannels: r.permitted_channels
  }));
}

function insideBlackout(windows: Array<{ from: string; to: string }>): boolean {
  const now = new Date().toISOString().slice(11, 16);
  return windows.some((w) => w.from <= now && now <= w.to);
}
