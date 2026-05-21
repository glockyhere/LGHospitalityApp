import { listChannelMaps } from "../../lib/api";

export default async function ChannelMapsPage({ searchParams }: { searchParams: { tenant?: string } }) {
  const maps = await listChannelMaps({ tenant: searchParams.tenant });

  return (
    <div className="page page--channel-maps">
      <header>
        <h1>RF / FTG channel maps</h1>
        <p>FTG (Free-To-Guest) TLL configuration bundles. Each map compiles to a signed TLLConfig XML pushed to the SI server.</p>
      </header>
      {maps.map((m) => (
        <article key={m.id} className="channel-map">
          <header>
            <h2>{m.name}</h2>
            <span>country: {m.countryCode}</span>
            <span>first slot: {m.defaultRfFirstSlot ?? "—"}</span>
            <span>{m.rfEntries.length} RF · {m.ipEntries.length} IP</span>
          </header>
          <details>
            <summary>RF entries</summary>
            <table>
              <thead><tr><th>Ch</th><th>Name</th><th>Freq (Hz)</th><th>Mod</th></tr></thead>
              <tbody>
                {m.rfEntries.map((e) => (
                  <tr key={e.channel}>
                    <td>{e.channel}</td>
                    <td>{e.name}</td>
                    <td>{e.frequency.toLocaleString()}</td>
                    <td>{e.modulation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </article>
      ))}
    </div>
  );
}
