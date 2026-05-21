"use client";
import { useRouter } from "next/navigation";

type Group = { id: string; name: string; propertyCount: number; region: string };

export function FleetFilters({ groups, initial }: { groups: Group[]; initial: Record<string, string> }) {
  const router = useRouter();

  const onChange = (k: string, v: string) => {
    const sp = new URLSearchParams(window.location.search);
    if (v) sp.set(k, v); else sp.delete(k);
    sp.delete("cursor");
    router.replace(`?${sp.toString()}`);
  };

  return (
    <div className="fleet-filters">
      <select defaultValue={initial.group ?? ""} onChange={(e) => onChange("group", e.target.value)}>
        <option value="">All groups</option>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>{g.name} ({g.propertyCount})</option>
        ))}
      </select>
      <select defaultValue={initial.channel ?? ""} onChange={(e) => onChange("channel", e.target.value)}>
        <option value="">Any channel</option>
        <option value="canary">canary</option>
        <option value="stable">stable</option>
        <option value="lts">lts</option>
      </select>
      <select defaultValue={initial.status ?? ""} onChange={(e) => onChange("status", e.target.value)}>
        <option value="">Any status</option>
        <option value="online">online</option>
        <option value="stale">stale</option>
        <option value="offline">offline</option>
        <option value="quarantined">quarantined</option>
      </select>
    </div>
  );
}
