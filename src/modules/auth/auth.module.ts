import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoogleTokenAdapter } from '@infrastructure/adapters/google-token.adapter';
import { TokenCookieAdapter } from '@infrastructure/adapters/token-cookie.adapter';
import { RbacModule } from '@modules/rbac/rbac.module';
import { UsersModule } from '@modules/users/users.module';
import { AuthController } from './controllers/auth.controller';
import { LoginAttemptEntity } from './entities/login-attempt.entity';
import { PasswordHistoryEntity } from './entities/password-history.entity';
import { PasswordResetTokenEntity } from './entities/password-reset-token.entity';
import { RefreshTokenEntity } from './entities/refresh-token.entity';
import { LoginAttemptsRepository } from './repositories/login-attempts.repository';
import { PasswordHistoriesRepository } from './repositories/password-histories.repository';
import { PasswordResetTokensRepository } from './repositories/password-reset-tokens.repository';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { AuthService } from './services/auth.service';
import { CredentialAuthService } from './services/credential-auth.service';
import { GoogleAuthService } from './services/google-auth.service';
import { LoginAuditService } from './services/login-audit.service';
import { PasswordManagementService } from './services/password-management.service';
import { TokenSessionService } from './services/token-session.service';
import { AccountSessionService } from '@modules/auth/services/account-session.service';
import { NotificationsModule } from '@modules/notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RefreshTokenEntity,
      PasswordResetTokenEntity,
      PasswordHistoryEntity,
      LoginAttemptEntity,
    ]),
    JwtModule.register({}),
    UsersModule,
    RbacModule,
    NotificationsModule
  ],
  controllers: [AuthController],
  providers: [
    GoogleTokenAdapter,
    TokenCookieAdapter,
    RefreshTokensRepository,
    PasswordResetTokensRepository,
    PasswordHistoriesRepository,
    LoginAttemptsRepository,
    TokenSessionService,
    LoginAuditService,
    PasswordManagementService,
    CredentialAuthService,
    GoogleAuthService,
    AuthService,
    AccountSessionService
  ],
  exports: [AuthService, TokenSessionService, LoginAuditService,AccountSessionService],
})
export class AuthModule {}
