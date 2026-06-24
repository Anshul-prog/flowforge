import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'crypto';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  orgId: string;
  role: string;
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
}

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Issues and validates JWTs. Access tokens are short-lived (15m) and stateless;
 * refresh tokens (7d) are bound to a Session row — we store only a SHA-256 hash
 * of the token, so a DB leak can't be used to mint access tokens.
 */
@Injectable()
export class TokensService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  issueAccessToken(payload: AccessTokenPayload): Promise<string> {
    return this.jwt.signAsync(payload, {
      secret: env.JWT_ACCESS_SECRET,
      expiresIn: ACCESS_TOKEN_TTL,
    });
  }

  /** Persists a Session and returns a signed refresh token bound to it. */
  async issueRefreshToken(userId: string, ctx: { ip?: string; userAgent?: string }): Promise<string> {
    const sid = randomUUID();
    const token = await this.jwt.signAsync({ sub: userId, sid } satisfies RefreshTokenPayload, {
      secret: env.JWT_REFRESH_SECRET,
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    });
    await this.prisma.session.create({
      data: {
        id: sid,
        userId,
        refreshToken: hashToken(token),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
        ipAddress: ctx.ip ?? null,
        userAgent: ctx.userAgent ?? null,
      },
    });
    return token;
  }

  verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    return this.jwt.verifyAsync<RefreshTokenPayload>(token, { secret: env.JWT_REFRESH_SECRET });
  }

  /** Returns the session iff it exists, matches the token hash, and is unexpired. */
  async findValidSession(sid: string, token: string): Promise<{ id: string } | null> {
    const session = await this.prisma.session.findUnique({ where: { id: sid } });
    if (!session || session.refreshToken !== hashToken(token) || session.expiresAt < new Date()) {
      return null;
    }
    return session;
  }

  async revokeSession(sid: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { id: sid } });
  }

  /** Short-lived (1h) password-reset token, distinct from auth tokens via `purpose`. */
  signPasswordResetToken(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId, purpose: 'pwreset' }, {
      secret: env.JWT_ACCESS_SECRET,
      expiresIn: '1h',
    });
  }

  /** Returns the userId for a valid reset token, or null. */
  async verifyPasswordResetToken(token: string): Promise<string | null> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; purpose?: string }>(token, {
        secret: env.JWT_ACCESS_SECRET,
      });
      return payload.purpose === 'pwreset' ? payload.sub : null;
    } catch {
      return null;
    }
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
