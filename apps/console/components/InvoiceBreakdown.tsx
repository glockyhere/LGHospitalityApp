import type { InvoiceCycle } from "@procentric/schemas";

export function InvoiceBreakdown({ cycle }: { cycle: InvoiceCycle }) {
  return (
    <section className="invoice">
      <table>
        <thead>
          <tr><th>Line</th><th>Units</th><th>Rate</th><th>Subtotal</th></tr>
        </thead>
        <tbody>
          {cycle.lines.map((l) => (
            <tr key={l.code}>
              <td>{l.label}</td>
              <td>{l.units.toLocaleString()}</td>
              <td>{formatRate(l.rateMinorUnits, cycle.currency)}</td>
              <td>{formatTotal(l.subtotalMinorUnits, cycle.currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={3}>Total</td><td>{formatTotal(cycle.totalMinorUnits, cycle.currency)}</td></tr>
        </tfoot>
      </table>
    </section>
  );
}

function formatRate(minor: number, ccy: string) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: ccy, minimumFractionDigits: 4 }).format(minor / 10_000);
}
function formatTotal(minor: number, ccy: string) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: ccy }).format(minor / 100);
}
