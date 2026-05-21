import type { IncidentRecord } from "@procentric/schemas";

export function IncidentLane({ incidents }: { incidents: IncidentRecord[] }) {
  if (incidents.length === 0) return <p>No active incidents.</p>;
  return (
    <ul className="incident-lane">
      {incidents.map((i) => (
        <li key={i.id} data-severity={i.severity}>
          <span className={`pill pill--${i.severity === "P1" ? "crit" : i.severity === "P2" ? "warn" : "ok"}`}>{i.severity}</span>
          <strong>{i.summary}</strong>
          <span>{i.affectedDeviceCount.toLocaleString()} devices</span>
          <time dateTime={i.openedAt}>{new Date(i.openedAt).toLocaleString()}</time>
        </li>
      ))}
    </ul>
  );
}
