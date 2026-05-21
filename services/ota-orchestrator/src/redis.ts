import Redis from "ioredis";
export async function connectRedis(url: string): Promise<Redis> {
  const r = new Redis(url, { maxRetriesPerRequest: null, enableReadyCheck: true });
  await r.ping();
  return r;
}
