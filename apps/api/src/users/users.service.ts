import { Injectable, NotFoundException } from '@nestjs/common';
import { ApiErrorCode } from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';
import type { UpdateProfileDto } from './users.dto';

/** Reads and updates the current user's profile (incl. their org memberships). */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { memberships: { include: { org: true }, orderBy: { joinedAt: 'asc' } } },
    });
    if (!user) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'User not found.' });
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      memberships: user.memberships.map((m) => ({
        orgId: m.orgId,
        orgName: m.org.name,
        orgSlug: m.org.slug,
        role: m.role,
      })),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { name: dto.name, avatarUrl: dto.avatarUrl },
    });
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    };
  }
}
