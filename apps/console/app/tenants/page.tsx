import Link from "next/link";
import { listTenants } from "../../lib/api";
import { TenantCard } from "../../components/TenantCard";

export default async function TenantsPage() {
  const tenants = await listTenants({ includeSuspended: true });
  const byBracket = groupByBracket(tenants);

  return (
    <div className="page page--tenants">
      <h1>Tenants</h1>
      {Object.entries(byBracket).map(([bracket, items]) => (
        <section key={bracket}>
          <h2>{bracket}</h2>
          <ul className="tenant-grid">
            {items.map((t) => (
              <li key={t.id}>
                <Link href={`/fleet?tenant=${t.slug}`}>
                  <TenantCard tenant={t} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function groupByBracket(tenants: Awaited<ReturnType<typeof listTenants>>) {
  return tenants.reduce((acc, t) => {
    const k = t.billingBracket ?? "unassigned";
    (acc[k] ??= []).push(t);
    return acc;
  }, {} as Record<string, typeof tenants>);
}
