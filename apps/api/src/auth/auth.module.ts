import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TokensService } from './tokens.service';
import { UsersModule } from '../users/users.module';
import { env } from '../config/env';

@Module({
  imports: [
    // Global so the APP_GUARD (registered in AppModule) can inject JwtService.
    JwtModule.register({ global: true, secret: env.JWT_ACCESS_SECRET }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, TokensService],
})
export class AuthModule {}
