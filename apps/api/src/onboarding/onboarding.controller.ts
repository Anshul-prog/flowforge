import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser, type AuthUser } from '../common/decorators/current-user.decorator';

@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly prisma: PrismaService) {}

  /** Getting-started checklist for the current org. */
  @Get('status')
  async status(@CurrentUser() user: AuthUser) {
    const [workflows, credentials, executions] = await Promise.all([
      this.prisma.workflow.count({ where: { orgId: user.orgId, deletedAt: null } }),
      this.prisma.credential.count({ where: { orgId: user.orgId } }),
      this.prisma.execution.count({ where: { orgId: user.orgId } }),
    ]);
    return {
      hasWorkflow: workflows > 0,
      hasCredential: credentials > 0,
      hasExecution: executions > 0,
    };
  }
}
