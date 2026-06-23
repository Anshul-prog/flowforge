import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrgRole, Plan } from '@flowforge/db';
import { ApiErrorCode } from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/slug';

const MANAGER_ROLES: OrgRole[] = [OrgRole.OWNER, OrgRole.ADMIN];

type InvitableRole = 'ADMIN' | 'BUILDER' | 'VIEWER';

/** Organization creation, membership listing, and member invitations. */
@Injectable()
export class OrgsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, name: string) {
    const slug = await this.uniqueSlug(name);
    const org = await this.prisma.$transaction(async (tx) => {
      const created = await tx.organization.create({
        data: { name, slug, ownerId: userId, plan: Plan.FREE },
      });
      await tx.orgMember.create({ data: { orgId: created.id, userId, role: OrgRole.OWNER } });
      return created;
    });
    return { id: org.id, name: org.name, slug: org.slug, plan: org.plan, role: OrgRole.OWNER };
  }

  async listForUser(userId: string) {
    const memberships = await this.prisma.orgMember.findMany({
      where: { userId },
      orderBy: { joinedAt: 'asc' },
      include: { org: true },
    });
    return memberships.map((m) => ({
      id: m.org.id,
      name: m.org.name,
      slug: m.org.slug,
      plan: m.org.plan,
      role: m.role,
    }));
  }

  async listMembers(orgId: string, userId: string) {
    await this.requireMembership(orgId, userId);
    const members = await this.prisma.orgMember.findMany({
      where: { orgId },
      orderBy: { joinedAt: 'asc' },
      include: { user: true },
    });
    return members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      joinedAt: m.joinedAt,
    }));
  }

  /** Adds a member by email. If the user doesn't exist yet a placeholder account
   * is created (email invitations are wired up in Step 9). Caller must be OWNER/ADMIN. */
  async invite(orgId: string, callerId: string, email: string, role: InvitableRole) {
    const caller = await this.requireMembership(orgId, callerId);
    if (!MANAGER_ROLES.includes(caller.role)) {
      throw new ForbiddenException({
        code: ApiErrorCode.UNAUTHORIZED,
        message: 'Only owners and admins can invite members.',
      });
    }

    const user = await this.prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: email.split('@')[0] || email },
    });

    const existing = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId: user.id } },
    });
    if (existing) {
      throw new ConflictException({
        code: ApiErrorCode.CONFLICT,
        message: 'User is already a member of this organization.',
      });
    }

    const member = await this.prisma.orgMember.create({
      data: { orgId, userId: user.id, role },
    });
    return {
      id: member.id,
      userId: user.id,
      email: user.email,
      role: member.role,
      joinedAt: member.joinedAt,
    };
  }

  private async requireMembership(orgId: string, userId: string) {
    const membership = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId } },
    });
    if (!membership) {
      throw new NotFoundException({
        code: ApiErrorCode.NOT_FOUND,
        message: 'Organization not found or access denied.',
      });
    }
    return membership;
  }

  private async uniqueSlug(name: string): Promise<string> {
    const base = slugify(name);
    let slug = base;
    let suffix = 1;
    while (await this.prisma.organization.findUnique({ where: { slug } })) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }
    return slug;
  }
}
