import Redis from "ioredis";

export const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    })
  : null;

redis?.on("error", (error) => {
  console.error("Redis error", error.message);
});

export async function redisStatus(): Promise<"ok" | "down" | "disabled"> {
  if (!redis) return "disabled";
  try {
    if (redis.status === "wait") await redis.connect();
    const pong = await redis.ping();
    return pong === "PONG" ? "ok" : "down";
  } catch {
    return "down";
  }
}
