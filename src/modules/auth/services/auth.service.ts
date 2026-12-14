import { Injectable } from '@nestjs/common';
import { PaginationQueryInput } from '@common/contracts/pagination.schema';
import {
  ChangePasswordInput,
  ConfirmPasswordResetInput,
  ForgotPasswordInput,
  GoogleAuthInput,
  LoginManualInput,
  RefreshTokenInput,
  RegisterManualInput,
} from '../dto/auth.schema';
import { LoginAttemptFilter } from '../repositories/login-attempts.repository';
import { CredentialAuthService } from './credential-auth.service';
import { GoogleAuthService } from './google-auth.service';
import { LoginAuditService } from './login-audit.service';
import { PasswordManagementService } from './password-management.service';
import {
  AuthSessionTokens,
  TokenSessionService,
} from './token-session.service';

export interface AuthRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly credentialAuth: CredentialAuthService,
    private readonly googleAuth: GoogleAuthService,
    private readonly tokenSession: TokenSessionService,
    private readonly passwordMgmt: PasswordManagementService,
    private readonly loginAudit: LoginAuditService,
  ) {}

  registerManual(
    input: RegisterManualInput,
    meta: AuthRequestMeta = {},
  ): Promise<AuthSessionTokens> {
    return this.credentialAuth.registerManual(input, meta);
  }

  loginManual(
    input: LoginManualInput,
    meta: AuthRequestMeta = {},
  ): Promise<AuthSessionTokens> {
    return this.credentialAuth.loginManual(input, meta);
  }

  authenticateWithGoogle(
    input: GoogleAuthInput,
    meta: AuthRequestMeta = {},
  ): Promise<AuthSessionTokens> {
    return this.googleAuth.authenticateWithGoogle(input, meta);
  }

  refreshSession(
    input: RefreshTokenInput,
    cookieToken?: string,
  ): Promise<AuthSessionTokens> {
    const rawToken = input.refreshToken || cookieToken || '';
    return this.tokenSession.rotateRefreshToken(rawToken, input.clientType);
  }

  async logoutSession(
    input: RefreshTokenInput,
    cookieToken?: string,
  ): Promise<{ loggedOut: true }> {
    await this.tokenSession.revokeRefreshToken(
      input.refreshToken || cookieToken,
    );
    return { loggedOut: true };
  }

  forgotPassword(input: ForgotPasswordInput, meta: AuthRequestMeta = {}) {
    return this.passwordMgmt.requestPasswordReset(input.email, meta);
  }

  resetPassword(input: ConfirmPasswordResetInput, meta: AuthRequestMeta = {}) {
    return this.passwordMgmt.confirmPasswordReset(
      input.token,
      input.newPassword,
      meta,
    );
  }

  changePassword(
    userId: string,
    input: ChangePasswordInput,
    meta: AuthRequestMeta = {},
  ) {
    return this.passwordMgmt.changePassword(
      userId,
      input.currentPassword,
      input.newPassword,
      meta,
    );
  }

  getPasswordHistory(userId: string, query: PaginationQueryInput) {
    return this.passwordMgmt.getPasswordHistory(userId, query);
  }

  getLoginAttempts(query: PaginationQueryInput, filter: LoginAttemptFilter) {
    return this.loginAudit.listAttempts(query, filter);
  }
}
