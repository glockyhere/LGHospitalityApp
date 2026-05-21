"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FleetSnapshot } from "@procentric/schemas";

export function FleetTable({ rows, nextCursor }: { rows: FleetSnapshot["rows"]; nextCursor?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const loadMore = () => start(() => {
    const sp = new URLSearchParams(window.location.search);
    sp.set("cursor", nextCursor!);
    router.replace(`?${sp.toString()}`);
  });

  return (
    <div className="fleet-table">
      <table>
        <thead>
          <tr>
            <th>Device ID</th>
            <th>Property</th>
            <th>LG model series</th>
            <th>Firmware (.epk)</th>
            <th>Channel</th>
            <th>Last seen</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.deviceId}>
              <td><code>{r.deviceId.slice(0, 12)}…</code></td>
              <td>{r.propertyName}</td>
              <td><code>{r.modelSeries}</code></td>
              <td>{r.firmwareSemver}</td>
              <td>{r.channel}</td>
              <td>{relTime(r.lastSeenAt)}</td>
              <td><span className={`pill pill--${statusTone(r.status)}`}>{r.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {nextCursor && (
        <button onClick={loadMore} disabled={pending}>
          {pending ? "loading…" : "Load next 100"}
        </button>
      )}
    </div>
  );
}

function statusTone(s: string) {
  if (s === "online") return "ok";
  if (s === "stale") return "warn";
  return "crit";
}

function relTime(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  if (d < 60_000) return "just now";
  if (d < 3_600_000) return `${Math.floor(d / 60_000)}m ago`;
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)}h ago`;
  return `${Math.floor(d / 86_400_000)}d ago`;
}
