import { decodeWireFrame, encodeWireFrame } from "@procentric/protocol";

export class ChannelRouter implements DurableObject {
  private clients = new Set<WebSocket>();

  constructor(private state: DurableObjectState, private env: unknown) {}

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get("upgrade") !== "websocket") {
      return new Response("expected websocket upgrade", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.accept(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  private accept(ws: WebSocket) {
    ws.accept();
    this.clients.add(ws);
    ws.addEventListener("message", (ev) => {
      const frame = decodeWireFrame(ev.data as ArrayBuffer);
      this.broadcast(frame);
    });
    ws.addEventListener("close", () => this.clients.delete(ws));
  }

  private broadcast(frame: unknown) {
    const payload = encodeWireFrame(frame);
    for (const c of this.clients) {
      try { c.send(payload); } catch { this.clients.delete(c); }
    }
  }
}
