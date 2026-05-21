import { Suspense } from "react";
import { listFleet, listFleetGroups } from "../../lib/api";
import { FleetTable } from "../../components/FleetTable";
import { FleetMap } from "../../components/FleetMap";
import { FleetFilters } from "../../components/FleetFilters";

export const dynamic = "force-dynamic";

export default async function FleetPage({ searchParams }: { searchParams: Record<string, string> }) {
  const tenant = searchParams.tenant;
  if (!tenant) throw new Error("missing tenant slug");

  const [fleet, groups] = await Promise.all([
    listFleet({ tenant, cursor: searchParams.cursor }),
    listFleetGroups({ tenant })
  ]);

  return (
    <div className="page page--fleet">
      <header className="page__header">
        <h1>Fleet</h1>
        <p>{fleet.totalDevices.toLocaleString()} devices across {groups.length} properties</p>
      </header>
      <FleetFilters groups={groups} initial={searchParams} />
      <div className="page__split">
        <Suspense fallback={<div>charting fleet topology</div>}>
          <FleetMap geo={fleet.geo} />
        </Suspense>
        <FleetTable rows={fleet.rows} nextCursor={fleet.nextCursor} />
      </div>
    </div>
  );
}

export const metadata = {
  title: "Fleet — Pro:Centric Cloud"
};
