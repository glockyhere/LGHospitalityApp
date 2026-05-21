import { listRemoteSessions } from "../../lib/api";
import { RemoteSessionShelf } from "../../components/RemoteSessionShelf";

export default async function SessionsPage({ searchParams }: { searchParams: { tenant?: string } }) {
  const sessions = await listRemoteSessions({ tenant: searchParams.tenant!, state: "any" });
  return (
    <div className="page page--sessions">
      <h1>Remote sessions</h1>
      <p>Operator screen-share into any device for live support.</p>
      <RemoteSessionShelf sessions={sessions} />
    </div>
  );
}
