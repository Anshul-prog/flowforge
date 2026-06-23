import { Controller, Delete, Get, Param, Post, Query, Sse } from '@nestjs/common';
import { ExecutionsService } from './executions.service';
import { CurrentUser, type AuthUser } from '../common/decorators/current-user.decorator';
import { AuditAction } from '../common/decorators/audit-action.decorator';
import { RawResponse } from '../common/decorators/raw-response.decorator';

@Controller('executions')
export class ExecutionsController {
  constructor(private readonly executions: ExecutionsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('workflowId') workflowId?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
  ) {
    return this.executions.list(user.orgId, {
      workflowId,
      status,
      from,
      to,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.executions.get(user.orgId, id);
  }

  @Delete(':id')
  @AuditAction('execution.cancelled')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.executions.cancel(user.orgId, id);
  }

  @Post(':id/retry')
  @AuditAction('execution.retried')
  retry(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.executions.retry(user.orgId, user.userId, id);
  }

  @Sse(':id/logs')
  @RawResponse()
  logs(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.executions.streamLogs(user.orgId, id);
  }
}
