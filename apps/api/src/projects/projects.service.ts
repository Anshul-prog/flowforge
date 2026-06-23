import { Injectable, NotFoundException } from '@nestjs/common';
import { ApiErrorCode } from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateProjectDto } from './projects.dto';

const DEFAULT_COLOR = '#6366f1';

/** Project CRUD, scoped to the caller's org. */
@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  create(orgId: string, dto: CreateProjectDto) {
    return this.prisma.project.create({
      data: { orgId, name: dto.name, color: dto.color ?? DEFAULT_COLOR },
    });
  }

  list(orgId: string) {
    return this.prisma.project.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { workflows: true } } },
    });
  }

  async remove(orgId: string, id: string) {
    const existing = await this.prisma.project.findFirst({ where: { id, orgId } });
    if (!existing) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Project not found.' });
    }
    await this.prisma.project.delete({ where: { id } });
    return { id, deleted: true };
  }
}
