
import { createClient } from "redis";
import { env } from "./env.js";

const redis = env.redisUrl
  ? createClient({
      url: env.redisUrl,
      socket: {
        reconnectStrategy: (retries) =>
          Math.min(retries * 500, 5000),
      },
    })
  : null;

let connectionPromise: Promise<void> | null = null;

redis?.on("error", (error) => {
  console.error("[Redis]", error.message);
});

export async function getRedis() {
  if (!redis) return null;

  if (!redis.isOpen) {
    if (!connectionPromise) {
      connectionPromise = redis
        .connect()
        .then(() => undefined)
        .catch((error) => {
          connectionPromise = null;
          throw error;
        });
    }

    try {
      await connectionPromise;
    } catch {
      return null;
    }
  }

  return redis.isReady ? redis : null;
}
