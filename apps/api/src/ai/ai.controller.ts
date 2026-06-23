import { Body, Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AiService } from './ai.service';
import { CurrentUser, type AuthUser } from '../common/decorators/current-user.decorator';
import { AuditAction } from '../common/decorators/audit-action.decorator';
import { RawResponse } from '../common/decorators/raw-response.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  BuildSchema,
  DiagnoseSchema,
  SuggestNextSchema,
  type BuildDto,
  type DiagnoseDto,
  type SuggestNextDto,
} from './ai.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  /** SSE stream (POST): emits progress tokens then the generated workflow definition. */
  @Post('build')
  @RawResponse()
  @AuditAction('ai.workflow_built')
  async build(
    @CurrentUser() _user: AuthUser,
    @Body(new ZodValidationPipe(BuildSchema)) dto: BuildDto,
    @Res() res: Response,
  ): Promise<void> {
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.flushHeaders();
    try {
      await this.ai.buildStream(dto.prompt, (event) => res.write(`data: ${JSON.stringify(event)}\n\n`));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI build failed';
      res.write(`data: ${JSON.stringify({ type: 'error', message })}\n\n`);
    }
    res.end();
  }

  @Post('diagnose')
  @AuditAction('ai.diagnosed')
  diagnose(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(DiagnoseSchema)) dto: DiagnoseDto,
  ) {
    return this.ai.diagnose(user.orgId, dto.executionId);
  }

  @Post('suggest-next')
  suggestNext(
    @CurrentUser() _user: AuthUser,
    @Body(new ZodValidationPipe(SuggestNextSchema)) dto: SuggestNextDto,
  ) {
    return this.ai.suggestNext(dto.currentNodes, dto.lastNodeType);
  }
}
