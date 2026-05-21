"use client";

export function FleetMap({ geo }: { geo: Array<{ lat: number; lng: number; n: number }> }) {
  const totals = geo.reduce((acc, p) => acc + p.n, 0);
  return (
    <div className="fleet-map" aria-label="fleet geographic distribution">
      <div className="fleet-map__placeholder">
        <p>Geo distribution</p>
        <p>{geo.length} properties · {totals.toLocaleString()} devices</p>
      </div>
    </div>
  );
}
