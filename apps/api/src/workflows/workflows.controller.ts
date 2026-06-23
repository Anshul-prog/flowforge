import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { WorkflowsService } from './workflows.service';
import { ExecutionsService } from '../executions/executions.service';
import { TriggerExecutionSchema, type TriggerExecutionDto } from '../executions/executions.dto';
import { CurrentUser, type AuthUser } from '../common/decorators/current-user.decorator';
import { AuditAction } from '../common/decorators/audit-action.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  ActivateSchema,
  CreateWorkflowSchema,
  SaveVersionSchema,
  UpdateWorkflowSchema,
  type ActivateDto,
  type CreateWorkflowDto,
  type SaveVersionDto,
  type UpdateWorkflowDto,
} from './workflows.dto';

@Controller('workflows')
export class WorkflowsController {
  constructor(
    private readonly workflows: WorkflowsService,
    private readonly executions: ExecutionsService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('projectId') projectId?: string,
    @Query('tag') tag?: string,
    @Query('status') status?: string,
  ) {
    const active = status === 'active' ? true : status === 'inactive' ? false : undefined;
    return this.workflows.list(user.orgId, { projectId, tag, active });
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateWorkflowSchema)) dto: CreateWorkflowDto,
  ) {
    return this.workflows.create(user.orgId, user.userId, dto);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.workflows.get(user.orgId, id);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateWorkflowSchema)) dto: UpdateWorkflowDto,
  ) {
    return this.workflows.update(user.orgId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.workflows.softDelete(user.orgId, id);
  }

  @Post(':id/activate')
  @AuditAction('workflow.activated')
  activate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ActivateSchema)) dto: ActivateDto,
  ) {
    return this.workflows.setActive(user.orgId, id, dto.active);
  }

  @Post(':id/duplicate')
  @AuditAction('workflow.duplicated')
  duplicate(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.workflows.duplicate(user.orgId, user.userId, id);
  }

  @Get(':id/versions')
  versions(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.workflows.listVersions(user.orgId, id);
  }

  @Post(':id/versions')
  @AuditAction('workflow.version_saved')
  saveVersion(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(SaveVersionSchema)) dto: SaveVersionDto,
  ) {
    return this.workflows.saveVersion(user.orgId, user.userId, id, dto);
  }

  @Post(':id/execute')
  @AuditAction('workflow.executed')
  execute(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(TriggerExecutionSchema)) dto: TriggerExecutionDto,
  ) {
    return this.executions.trigger(user.orgId, user.userId, id, dto.inputData ?? {}, 'TEST');
  }
}
