import { listProIdiomBlocks } from "../../lib/api";

export default async function ProIdiomPage({ searchParams }: { searchParams: { tenant?: string } }) {
  const blocks = await listProIdiomBlocks({ tenant: searchParams.tenant });

  return (
    <div className="page page--proidiom">
      <header>
        <h1>Pro:Idiom CAS key blocks</h1>
        <p>
          Wrapped Pro:Idiom conditional-access keys per property. Keys rotate every 90 days; rotations
          are pushed to all enrolled webOS Hospitality devices via the SI server handshake. Wrapping
          uses AES-256-GCM under the per-region KEK.
        </p>
      </header>
      <table>
        <thead><tr><th>Block</th><th>Property</th><th>Rotated</th><th>Retires</th></tr></thead>
        <tbody>
          {blocks.map((b) => (
            <tr key={b.blockId}>
              <td><code>{b.blockId}</code></td>
              <td>{b.propertyId}</td>
              <td>{new Date(b.rotatedAt).toLocaleString()}</td>
              <td>{new Date(b.retiresAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
