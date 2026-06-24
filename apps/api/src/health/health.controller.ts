import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness + Neon connectivity check. Public (no auth). */
  @Public()
  @Get()
  async health() {
    let database = 'connected';
    let status = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'disconnected';
      status = 'degraded';
    }
    return { status, database, timestamp: new Date().toISOString() };
  }
}
