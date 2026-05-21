import { listIpkApps } from "../../lib/api";

export default async function IpkAppsPage({ searchParams }: { searchParams: { tenant?: string } }) {
  const apps = await listIpkApps({ tenant: searchParams.tenant });

  return (
    <div className="page page--ipk">
      <header>
        <h1>IPK channel apps</h1>
        <p>HTML5 IPK packages bound to a virtual TV channel slot. Pushed to webOS Hospitality devices via the SI server.</p>
      </header>
      <table>
        <thead>
          <tr><th>Bundle ID</th><th>Name</th><th>Version</th><th>IPK file</th><th>Slot</th><th>Signed by</th></tr>
        </thead>
        <tbody>
          {apps.map((a) => (
            <tr key={a.id}>
              <td><code>{a.bundleId}</code></td>
              <td>{a.name}</td>
              <td>{a.semver}</td>
              <td><code>{a.ipkFilename}</code></td>
              <td>{a.channelNumber ?? "—"}</td>
              <td>{a.signedBy}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
