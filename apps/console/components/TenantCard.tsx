import type { Tenant } from "@procentric/schemas";

export function TenantCard({ tenant }: { tenant: Tenant }) {
  return (
    <article className="tenant-card">
      <header>
        <h3>{tenant.name}</h3>
        <span className="pill">{tenant.billingBracket}</span>
      </header>
      <dl>
        <dt>Properties</dt><dd>{tenant.propertyCount}</dd>
        <dt>Devices</dt><dd>{tenant.deviceCount.toLocaleString()}</dd>
        <dt>Region</dt><dd>{tenant.preferredRegion}</dd>
        <dt>State</dt><dd>{tenant.state}</dd>
      </dl>
    </article>
  );
}
