import { Injectable, NotFoundException } from '@nestjs/common';
import { encryptJson } from '@flowforge/db';
import { ApiErrorCode, type CredentialSummary } from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateCredentialDto } from './credentials.dto';

interface CredentialRow {
  id: string;
  name: string;
  type: string;
  nodeType: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Stores credentials encrypted at rest (AES-256-GCM) and never returns the secret payload. */
@Injectable()
export class CredentialsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(orgId: string, dto: CreateCredentialDto): Promise<CredentialSummary> {
    const credential = await this.prisma.credential.create({
      data: {
        orgId,
        name: dto.name,
        type: dto.type,
        nodeType: dto.nodeType,
        dataEnc: encryptJson(dto.data),
      },
    });
    return toSummary(credential);
  }

  async list(orgId: string): Promise<CredentialSummary[]> {
    const credentials = await this.prisma.credential.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
    });
    return credentials.map(toSummary);
  }

  async remove(orgId: string, id: string) {
    const existing = await this.prisma.credential.findFirst({ where: { id, orgId } });
    if (!existing) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Credential not found.' });
    }
    await this.prisma.credential.delete({ where: { id } });
    return { id, deleted: true };
  }
}

function toSummary(c: CredentialRow): CredentialSummary {
  return {
    id: c.id,
    name: c.name,
    type: c.type,
    nodeType: c.nodeType,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}
