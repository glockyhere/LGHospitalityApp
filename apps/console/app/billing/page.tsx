import { getInvoiceCycle, listMeteredEvents } from "../../lib/api";
import { InvoiceBreakdown } from "../../components/InvoiceBreakdown";
import { MeteringChart } from "../../components/MeteringChart";

export default async function BillingPage({ searchParams }: { searchParams: { tenant?: string; cycle?: string } }) {
  const cycle = await getInvoiceCycle({
    tenant: searchParams.tenant!,
    cycle: searchParams.cycle ?? "current"
  });

  const metered = await listMeteredEvents({
    tenant: searchParams.tenant!,
    from: cycle.startedAt,
    to: cycle.closesAt
  });

  return (
    <div className="page page--billing">
      <header>
        <h1>Billing — {cycle.label}</h1>
        <p>Cycle closes {new Date(cycle.closesAt).toLocaleDateString("en-GB")}</p>
      </header>
      <InvoiceBreakdown cycle={cycle} />
      <MeteringChart series={metered.series} dimension="device-hour" />
    </div>
  );
}
