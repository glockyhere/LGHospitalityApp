"use client";
import { useMemo } from "react";
import type { TelemetryWindow } from "@procentric/schemas";

export function TelemetryHeatmap({ telemetry }: { telemetry: TelemetryWindow }) {
  const cells = useMemo(() => {
    return telemetry.lanes.flatMap((lane, li) =>
      lane.buckets.map((b, bi) => ({
        x: bi, y: li, v: b.errorRate, label: `${lane.name} · ${b.startedAt}`
      }))
    );
  }, [telemetry]);

  const max = Math.max(0.0001, ...cells.map((c) => c.v));

  return (
    <div className="heatmap">
      <div className="heatmap__grid" style={{ gridTemplateColumns: `repeat(${telemetry.lanes[0]?.buckets.length ?? 1}, 1fr)` }}>
        {cells.map((c) => (
          <div
            key={`${c.x}-${c.y}`}
            className="heatmap__cell"
            title={c.label}
            style={{ background: `rgba(226, 106, 106, ${Math.min(0.9, c.v / max)})` }}
          />
        ))}
      </div>
    </div>
  );
}
