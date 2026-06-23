import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrgsModule } from './orgs/orgs.module';
import { WorkflowsModule } from './workflows/workflows.module';
import { CredentialsModule } from './credentials/credentials.module';
import { ProjectsModule } from './projects/projects.module';
import { ExecutionsModule } from './executions/executions.module';
import { NodesModule } from './nodes/nodes.module';
import { CollabModule } from './collab/collab.module';
import { AiModule } from './ai/ai.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { env } from './config/env';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env.NODE_ENV === 'production' ? 'info' : 'debug',
        transport:
          env.NODE_ENV === 'development'
            ? { target: 'pino-pretty', options: { singleLine: true } }
            : undefined,
        redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      },
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    OrgsModule,
    WorkflowsModule,
    CredentialsModule,
    ProjectsModule,
    ExecutionsModule,
    NodesModule,
    CollabModule,
    AiModule,
  ],
  providers: [
    // Global JWT auth (opt out per-route with @Public()), response envelope, audit log, error mapping.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // ResponseInterceptor is registered first => outermost; AuditInterceptor runs
    // inner so it observes the raw handler result (for resourceId).
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
