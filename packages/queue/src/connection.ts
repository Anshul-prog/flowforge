import IORedis, { type Redis } from 'ioredis';

let connection: Redis | undefined;

/**
 * Shared ioredis connection for BullMQ. Uses REDIS_URL (Upstash `rediss://` TCP
 * endpoint — TLS is auto-enabled by the scheme). `maxRetriesPerRequest: null`
 * is required by BullMQ blocking commands.
 */
export function getRedisConnection(): Redis {
  if (!connection) {
    const url = process.env.REDIS_URL;
    if (!url) {
      throw new Error('REDIS_URL is not set');
    }
    connection = new IORedis(url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  }
  return connection;
}

export async function closeRedisConnection(): Promise<void> {
  if (connection) {
    await connection.quit();
    connection = undefined;
  }
}
