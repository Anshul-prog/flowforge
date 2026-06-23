import { PrismaClient } from '@prisma/client';

/**
 * Shared PrismaClient singleton. In development we cache the instance on
 * `globalThis` so hot-reloads (ts-node-dev / nest watch) don't open a new pool
 * on every reload and exhaust Postgres connections.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
