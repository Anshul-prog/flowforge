import type { AuthUser } from '../decorators/current-user.decorator';

// Augment Express's Request with the authenticated principal set by JwtAuthGuard.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
