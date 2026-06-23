import express, { type Request } from 'express';
import { prisma } from '@flowforge/db';
import { handleWebhook } from './webhook';
import { startCronScheduler } from './cron';
import { startPolling } from './poll';
import { redis } from './redis';
import { logger } from './logger';

const PORT = Number(process.env.TRIGGER_SERVER_PORT ?? 3002);

const app = express();
// Capture the raw body so webhook HMAC signatures can be verified.
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  }),
);

app.get('/health', (_req, res) => res.json({ success: true, data: { ok: true } }));
app.post('/webhooks/:path', (req, res) => {
  void handleWebhook(req, res);
});

async function main(): Promise<void> {
  await startCronScheduler();
  startPolling();
  app.listen(PORT, () => logger.info(`FlowForge trigger server listening on :${PORT}`));
}

async function shutdown(): Promise<void> {
  logger.info('Shutting down trigger server...');
  await redis.quit().catch(() => undefined);
  await prisma.$disconnect().catch(() => undefined);
  process.exit(0);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

void main().catch((error) => {
  logger.error(error, 'Trigger server failed to start');
  process.exit(1);
});
