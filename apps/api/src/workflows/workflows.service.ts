import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@flowforge/db';
import type { Workflow, WorkflowVersion } from '@flowforge/db';
import { ApiErrorCode } from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateWorkflowDto, SaveVersionDto, UpdateWorkflowDto } from './workflows.dto';

const EMPTY_DEFINITION = {
  nodes: [],
  edges: [],
  settings: { timezone: 'UTC', saveExecutionData: true, maxExecutionTimeMs: 300_000 },
} satisfies Prisma.InputJsonValue;

interface ListFilters {
  projectId?: string;
  tag?: string;
  active?: boolean;
}

type WorkflowWithVersion = Workflow & { activeVersion: WorkflowVersion | null };

/** Workflow CRUD, versioning, activation, and duplication — all scoped to an org. */
@Injectable()
export class WorkflowsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(orgId: string, filters: ListFilters) {
    const where: Prisma.WorkflowWhereInput = {
      orgId,
      deletedAt: null,
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
      ...(filters.tag ? { tags: { has: filters.tag } } : {}),
      ...(filters.active !== undefined ? { isActive: filters.active } : {}),
    };
    return this.prisma.workflow.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        isPublished: true,
        tags: true,
        projectId: true,
        activeVersionId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async create(orgId: string, userId: string, dto: CreateWorkflowDto) {
    await this.assertProject(orgId, dto.projectId);
    const workflow = await this.prisma.$transaction(async (tx) => {
      const wf = await tx.workflow.create({
        data: {
          orgId,
          creatorId: userId,
          name: dto.name,
          description: dto.description,
          projectId: dto.projectId,
          tags: dto.tags ?? [],
        },
      });
      const version = await tx.workflowVersion.create({
        data: {
          workflowId: wf.id,
          version: 1,
          definition: EMPTY_DEFINITION,
          createdById: userId,
          changelog: 'Initial version',
        },
      });
      return tx.workflow.update({
        where: { id: wf.id },
        data: { activeVersionId: version.id },
        include: { activeVersion: true },
      });
    });
    return this.toDetail(workflow);
  }

  async get(orgId: string, id: string) {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id, orgId, deletedAt: null },
      include: { activeVersion: true },
    });
    if (!workflow) {
      throw workflowNotFound();
    }
    return this.toDetail(workflow);
  }

  async update(orgId: string, id: string, dto: UpdateWorkflowDto) {
    await this.ensureExists(orgId, id);
    await this.assertProject(orgId, dto.projectId ?? undefined);
    const data: Prisma.WorkflowUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.tags !== undefined) data.tags = dto.tags;
    if (dto.projectId !== undefined) {
      data.project = dto.projectId === null ? { disconnect: true } : { connect: { id: dto.projectId } };
    }
    const workflow = await this.prisma.workflow.update({
      where: { id },
      data,
      include: { activeVersion: true },
    });
    return this.toDetail(workflow);
  }

  async softDelete(orgId: string, id: string) {
    await this.ensureExists(orgId, id);
    await this.prisma.workflow.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return { id, deleted: true };
  }

  async setActive(orgId: string, id: string, active?: boolean) {
    const current = await this.ensureExists(orgId, id);
    const workflow = await this.prisma.workflow.update({
      where: { id },
      data: { isActive: active ?? !current.isActive },
      include: { activeVersion: true },
    });
    return this.toDetail(workflow);
  }

  async duplicate(orgId: string, userId: string, id: string) {
    const src = await this.prisma.workflow.findFirst({
      where: { id, orgId, deletedAt: null },
      include: { activeVersion: true },
    });
    if (!src) {
      throw workflowNotFound();
    }
    const definition = (src.activeVersion?.definition ?? EMPTY_DEFINITION) as Prisma.InputJsonValue;
    const duplicated = await this.prisma.$transaction(async (tx) => {
      const wf = await tx.workflow.create({
        data: {
          orgId,
          creatorId: userId,
          name: `${src.name} (copy)`,
          description: src.description,
          projectId: src.projectId,
          tags: src.tags,
        },
      });
      const version = await tx.workflowVersion.create({
        data: {
          workflowId: wf.id,
          version: 1,
          definition,
          createdById: userId,
          changelog: `Duplicated from ${src.name}`,
        },
      });
      return tx.workflow.update({
        where: { id: wf.id },
        data: { activeVersionId: version.id },
        include: { activeVersion: true },
      });
    });
    return this.toDetail(duplicated);
  }

  async listVersions(orgId: string, id: string) {
    await this.ensureExists(orgId, id);
    return this.prisma.workflowVersion.findMany({
      where: { workflowId: id },
      orderBy: { version: 'desc' },
      select: { id: true, version: true, changelog: true, createdById: true, createdAt: true },
    });
  }

  /** Saves a new immutable version and points the workflow's active version at it. */
  async saveVersion(orgId: string, userId: string, id: string, dto: SaveVersionDto) {
    await this.ensureExists(orgId, id);
    const last = await this.prisma.workflowVersion.findFirst({
      where: { workflowId: id },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    const version = await this.prisma.$transaction(async (tx) => {
      const created = await tx.workflowVersion.create({
        data: {
          workflowId: id,
          version: (last?.version ?? 0) + 1,
          definition: dto.definition as unknown as Prisma.InputJsonValue,
          changelog: dto.changelog,
          createdById: userId,
        },
      });
      await tx.workflow.update({ where: { id }, data: { activeVersionId: created.id } });
      return created;
    });
    return {
      id: version.id,
      version: version.version,
      changelog: version.changelog,
      createdAt: version.createdAt,
    };
  }

  private async ensureExists(orgId: string, id: string): Promise<Workflow> {
    const wf = await this.prisma.workflow.findFirst({ where: { id, orgId, deletedAt: null } });
    if (!wf) {
      throw workflowNotFound();
    }
    return wf;
  }

  private async assertProject(orgId: string, projectId: string | null | undefined): Promise<void> {
    if (!projectId) {
      return;
    }
    const project = await this.prisma.project.findFirst({ where: { id: projectId, orgId } });
    if (!project) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Project not found.' });
    }
  }

  private toDetail(wf: WorkflowWithVersion) {
    return {
      id: wf.id,
      name: wf.name,
      description: wf.description,
      isActive: wf.isActive,
      isPublished: wf.isPublished,
      tags: wf.tags,
      projectId: wf.projectId,
      activeVersionId: wf.activeVersionId,
      createdAt: wf.createdAt,
      updatedAt: wf.updatedAt,
      definition: wf.activeVersion?.definition ?? null,
    };
  }
}

function workflowNotFound(): NotFoundException {
  return new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Workflow not found.' });
}
