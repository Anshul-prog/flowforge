import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { OrgRole, Plan } from '@flowforge/db';
import type { User } from '@flowforge/db';
import { ApiErrorCode } from '@flowforge/types';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { slugify } from '../common/slug';
import { env } from '../config/env';
import { type AccessTokenPayload, TokensService } from './tokens.service';
import type { LoginDto, RegisterDto } from './auth.dto';

const BCRYPT_ROUNDS = 12;

interface RequestContext {
  ip?: string;
  userAgent?: string;
}
interface SafeUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt: Date;
}
interface ActiveOrg {
  id: string;
  name: string;
  slug: string;
  role: string;
}
interface AuthResult {
  user: SafeUser;
  org: ActiveOrg;
  accessToken: string;
  refreshToken: string;
}

/** Registration, login, refresh-token rotation, and logout. */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly mail: MailService,
  ) {}

  /** Creates a user, their first organization, and an OWNER membership, then issues tokens. */
  async register(dto: RegisterDto, ctx: RequestContext): Promise<AuthResult> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException({
        code: ApiErrorCode.CONFLICT,
        message: 'Email already registered.',
      });
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const slug = await this.uniqueOrgSlug(dto.orgName);

    const { user, org } = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: { name: dto.name, email: dto.email, passwordHash },
      });
      const createdOrg = await tx.organization.create({
        data: { name: dto.orgName, slug, ownerId: createdUser.id, plan: Plan.FREE },
      });
      await tx.orgMember.create({
        data: { orgId: createdOrg.id, userId: createdUser.id, role: OrgRole.OWNER },
      });
      return { user: createdUser, org: createdOrg };
    });

    return this.issueAuth(
      user,
      { id: org.id, name: org.name, slug: org.slug, role: OrgRole.OWNER },
      ctx,
    );
  }

  async login(dto: LoginDto, ctx: RequestContext): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException({
        code: ApiErrorCode.UNAUTHENTICATED,
        message: 'Invalid email or password.',
      });
    }
    const activeOrg = await this.firstActiveOrg(user.id);
    return this.issueAuth(user, activeOrg, ctx);
  }

  /** Verifies the refresh cookie, rotates the session, and mints a new token pair. */
  async refresh(
    token: string | undefined,
    ctx: RequestContext,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    if (!token) {
      throw new UnauthorizedException({
        code: ApiErrorCode.UNAUTHENTICATED,
        message: 'Missing refresh token.',
      });
    }
    const payload = await this.tokens.verifyRefreshToken(token).catch(() => null);
    if (!payload || !(await this.tokens.findValidSession(payload.sid, token))) {
      throw new UnauthorizedException({
        code: ApiErrorCode.UNAUTHENTICATED,
        message: 'Session expired or revoked.',
      });
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException({
        code: ApiErrorCode.UNAUTHENTICATED,
        message: 'User no longer exists.',
      });
    }

    await this.tokens.revokeSession(payload.sid);
    const activeOrg = await this.firstActiveOrg(user.id);
    const accessToken = await this.tokens.issueAccessToken(
      this.accessPayload(user.id, user.email, activeOrg),
    );
    const refreshToken = await this.tokens.issueRefreshToken(user.id, ctx);
    return { accessToken, refreshToken };
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) {
      return;
    }
    const payload = await this.tokens.verifyRefreshToken(token).catch(() => null);
    if (payload) {
      await this.tokens.revokeSession(payload.sid);
    }
  }

  /** Sends a reset link if the email exists; always resolves (no account enumeration). */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = await this.tokens.signPasswordResetToken(user.id);
      const link = `${env.FRONTEND_URL}/auth/reset-password?token=${encodeURIComponent(token)}`;
      await this.mail.send(
        user.email,
        'Reset your FlowForge password',
        `<p>Reset your password using the link below (valid for 1 hour):</p><p><a href="${link}">${link}</a></p>`,
      );
    }
  }

  /** Verifies the reset token, sets the new password, and revokes existing sessions. */
  async resetPassword(token: string, password: string): Promise<void> {
    const userId = await this.tokens.verifyPasswordResetToken(token);
    if (!userId) {
      throw new UnauthorizedException({
        code: ApiErrorCode.UNAUTHENTICATED,
        message: 'Invalid or expired reset token.',
      });
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    await this.prisma.session.deleteMany({ where: { userId } });
  }

  private async issueAuth(user: User, org: ActiveOrg, ctx: RequestContext): Promise<AuthResult> {
    const accessToken = await this.tokens.issueAccessToken(
      this.accessPayload(user.id, user.email, org),
    );
    const refreshToken = await this.tokens.issueRefreshToken(user.id, ctx);
    return { user: toSafeUser(user), org, accessToken, refreshToken };
  }

  private accessPayload(userId: string, email: string, org: ActiveOrg): AccessTokenPayload {
    return { sub: userId, email, orgId: org.id, role: org.role };
  }

  private async firstActiveOrg(userId: string): Promise<ActiveOrg> {
    const membership = await this.prisma.orgMember.findFirst({
      where: { userId },
      orderBy: { joinedAt: 'asc' },
      include: { org: true },
    });
    if (!membership) {
      throw new ForbiddenException({
        code: ApiErrorCode.UNAUTHORIZED,
        message: 'User has no organization.',
      });
    }
    return {
      id: membership.org.id,
      name: membership.org.name,
      slug: membership.org.slug,
      role: membership.role,
    };
  }

  private async uniqueOrgSlug(name: string): Promise<string> {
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

function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}
