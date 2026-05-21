export function buildFtgXml(map: {
  countryCode: string;
  rfEntries: Array<{ channel: number; name: string; frequency: number; modulation: string }>;
  ipEntries: Array<{ slot: number; name: string; url: string }>;
  defaultRfFirstSlot: number | null;
}): string {
  const rf = map.rfEntries
    .map((r) => `    <Channel index="${r.channel}" name="${esc(r.name)}" freq="${r.frequency}" mod="${r.modulation}"/>`)
    .join("\n");
  const ip = map.ipEntries
    .map((e) => `    <IpChannel slot="${e.slot}" name="${esc(e.name)}" url="${esc(e.url)}"/>`)
    .join("\n");
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<TLLConfig country="${map.countryCode}" defaultFirstSlot="${map.defaultRfFirstSlot ?? ""}">`,
    `  <RfChannelMap>`,
    rf,
    `  </RfChannelMap>`,
    `  <IpChannelMap>`,
    ip,
    `  </IpChannelMap>`,
    `</TLLConfig>`
  ].join("\n");
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
