import IORedis from 'ioredis';

const url = process.env.REDIS_URL;
if (!url) {
  throw new Error('REDIS_URL is not set');
}

export const redis = new IORedis(url, { maxRetriesPerRequest: null, enableReadyCheck: false });

/**
 * Distributed lock via SET NX EX — returns true if this instance won the lock.
 * Used to prevent duplicate cron/poll fires across multiple trigger-server instances.
 */
export async function acquireLock(key: string, ttlSeconds: number): Promise<boolean> {
  const result = await redis.set(key, '1', 'EX', ttlSeconds, 'NX');
  return result === 'OK';
}
