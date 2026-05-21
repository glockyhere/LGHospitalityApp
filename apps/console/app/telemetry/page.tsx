import { Suspense } from "react";
import { listIncidents, getTelemetryWindow } from "../../lib/api";
import { IncidentLane } from "../../components/IncidentLane";
import { TelemetryHeatmap } from "../../components/TelemetryHeatmap";

export default async function TelemetryPage({ searchParams }: { searchParams: { tenant?: string; window?: string } }) {
  const window = (searchParams.window as "1h" | "24h" | "7d") ?? "24h";
  const [incidents, telemetry] = await Promise.all([
    listIncidents({ tenant: searchParams.tenant!, window }),
    getTelemetryWindow({ tenant: searchParams.tenant!, window })
  ]);

  return (
    <div className="page page--telemetry">
      <h1>Live telemetry</h1>
      <Suspense fallback={<p>aligning ingest lanes</p>}>
        <TelemetryHeatmap telemetry={telemetry} />
      </Suspense>
      <IncidentLane incidents={incidents} />
    </div>
  );
}
