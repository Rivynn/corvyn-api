import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import * as config from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import express from 'express';
import * as actorType from '@common/contracts/actor.type';
import * as paginationSchema from '@common/contracts/pagination.schema';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { Public } from '@common/decorators/public.decorator';
import { RateLimit } from '@common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '@common/guards/rate-limit.guard';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import authConfig from '@config/auth.config';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import * as tokenCookieAdapter_1 from '@infrastructure/adapters/token-cookie.adapter';
import { AccountSessionService } from '@modules/auth/services/account-session.service';
import * as authSchema from '../dto/auth.schema';
import { CredentialAuthService } from '../services/credential-auth.service';
import { GoogleAuthService } from '../services/google-auth.service';
import { LoginAuditService } from '../services/login-audit.service';
import { PasswordManagementService } from '../services/password-management.service';
import {
  AuthSessionTokens,
  TokenSessionService,
} from '../services/token-session.service';

function extractClientMeta(req: express.Request): {
  ipAddress: string | null;
  userAgent: string | null;
} {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp =
    typeof forwarded === 'string' && forwarded.trim()
      ? forwarded.split(',')[0]?.trim()
      : null;

  const rawUa = req.headers['user-agent'];
  const userAgent = typeof rawUa === 'string' ? rawUa.slice(0, 255) : null;

  return {
    ipAddress: forwardedIp || req.ip || null,
    userAgent,
  };
}

@ApiTags(SWAGGER_TAGS.AUTH)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialAuthService: CredentialAuthService,
    private readonly googleAuthService: GoogleAuthService,
    private readonly tokenSessionService: TokenSessionService,
    private readonly passwordManagementService: PasswordManagementService,
    private readonly loginAuditService: LoginAuditService,
    private readonly tokenCookieAdapter: tokenCookieAdapter_1.TokenCookieAdapter,
    private readonly accountSessionService: AccountSessionService,
    @Inject(authConfig.KEY)
    private readonly authCfg: config.ConfigType<typeof authConfig>,
  ) {}

  private attachRefreshCookie(
    res: tokenCookieAdapter_1.CookieResponse,
    session: AuthSessionTokens,
  ): void {
    this.tokenCookieAdapter.setRefreshToken(
      res,
      session.refreshToken,
      session.refreshExpiresIn * 1000,
    );
  }

  @Post('register')
  @Public()
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 5, windowSeconds: 60, keyBy: 'ip' })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Daftar akun baru secara manual (email, username, nama lengkap, nomor HP & password)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'username', 'fullName', 'phoneNumber', 'password'],
      properties: {
        email: { type: 'string', example: 'user@corvyn.local' },
        username: { type: 'string', example: 'budi.santoso' },
        fullName: { type: 'string', example: 'Budi Santoso' },
        phoneNumber: { type: 'string', example: '081234567890' },
        password: { type: 'string', example: 'Rahasia123!' },
        clientType: { type: 'string', enum: ['web', 'mobile'], example: 'web' },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Registrasi berhasil dan sesi JWT diterbitkan',
  })
  async register(
    @Body(new ZodValidationPipe(authSchema.RegisterManualSchema))
    body: authSchema.RegisterManualInput,
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ): Promise<AuthSessionTokens> {
    const meta = extractClientMeta(req);
    const session = await this.credentialAuthService.registerManual(body, meta);
    this.attachRefreshCookie(res, session);
    return session;
  }

  @Post('login')
  @Public()
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 8, windowSeconds: 60, keyBy: 'ip_and_email' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login manual menggunakan username atau email & password',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['identifier', 'password'],
      properties: {
        identifier: {
          type: 'string',
          description: 'Username atau alamat email terdaftar',
          example: 'corvyn.owner@local.dev',
        },
        password: { type: 'string', example: 'CorvynOwner123!' },
        clientType: { type: 'string', enum: ['web', 'mobile'], example: 'web' },
      },
    },
  })
  @ApiOkResponse({
    description: 'Login berhasil dan token akses/refresh diterbitkan',
  })
  async login(
    @Body(new ZodValidationPipe(authSchema.LoginManualSchema))
    body: authSchema.LoginManualInput,
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ): Promise<AuthSessionTokens> {
    const meta = extractClientMeta(req);
    const session = await this.credentialAuthService.loginManual(body, meta);
    this.attachRefreshCookie(res, session);
    return session;
  }

  @Post('google')
  @Public()
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 15, windowSeconds: 60, keyBy: 'ip' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Login atau register otomatis menggunakan Google ID Token (auto-generate username & wajib no HP untuk akun baru)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['idToken'],
      properties: {
        idToken: { type: 'string', example: 'eyJhbGciOiJSUzI1NiIs...' },
        fullName: { type: 'string', example: 'Nama Opsional' },
        phoneNumber: {
          type: 'string',
          description: 'Wajib diisi saat pendaftaran akun baru via Google',
          example: '081234567890',
        },
        clientType: {
          type: 'string',
          enum: ['web', 'mobile'],
          example: 'mobile',
        },
      },
    },
  })
  @ApiOkResponse({ description: 'Autentikasi Google berhasil' })
  async google(
    @Body(new ZodValidationPipe(authSchema.GoogleAuthSchema))
    body: authSchema.GoogleAuthInput,
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ): Promise<AuthSessionTokens> {
    const meta = extractClientMeta(req);
    const session = await this.googleAuthService.authenticateWithGoogle(
      body,
      meta,
    );
    this.attachRefreshCookie(res, session);
    return session;
  }

  @Post('refresh')
  @Public()
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 20, windowSeconds: 60, keyBy: 'ip' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rotasi refresh token (via cookie web atau body mobile)',
  })
  @ApiBody({
    required: false,
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
        clientType: { type: 'string', enum: ['web', 'mobile'], example: 'web' },
      },
    },
  })
  @ApiOkResponse({ description: 'Token baru berhasil dirotasi' })
  async refresh(
    @Body(new ZodValidationPipe(authSchema.RefreshTokenSchema))
    body: authSchema.RefreshTokenInput,
    @Req() req: express.Request & { cookies?: Record<string, string> },
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ): Promise<AuthSessionTokens> {
    const meta = extractClientMeta(req);
    const cookieToken = req.cookies?.[this.authCfg.refreshCookieName];
    const tokenToRotate = body.refreshToken || cookieToken || '';
    const session = await this.tokenSessionService.rotateRefreshToken(
      tokenToRotate,
      body.clientType,
      meta,
    );
    this.attachRefreshCookie(res, session);
    return session;
  }

  @Post('logout')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cabut refresh token aktif dan hapus cookie sesi' })
  @ApiOkResponse({ description: 'Logout berhasil' })
  async logout(
    @Body(new ZodValidationPipe(authSchema.RefreshTokenSchema))
    body: authSchema.RefreshTokenInput,
    @Req() req: express.Request & { cookies?: Record<string, string> },
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ): Promise<{ loggedOut: true }> {
    const cookieToken = req.cookies?.[this.authCfg.refreshCookieName];
    await this.tokenSessionService.revokeRefreshToken(
      body.refreshToken || cookieToken,
    );
    this.tokenCookieAdapter.clearRefreshToken(res);
    return { loggedOut: true };
  }

  @Post('forgot-password')
  @Public()
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 5, windowSeconds: 60, keyBy: 'ip_and_email' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Minta token reset password berdasarkan email' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email'],
      properties: {
        email: { type: 'string', example: 'corvyn.owner@local.dev' },
      },
    },
  })
  @ApiOkResponse({ description: 'Permintaan reset password diproses' })
  async forgotPassword(
    @Body(new ZodValidationPipe(authSchema.ForgotPasswordSchema))
    body: authSchema.ForgotPasswordInput,
    @Req() req: express.Request,
  ) {
    return this.passwordManagementService.requestPasswordReset(
      body.email,
      extractClientMeta(req),
    );
  }

  @Post('reset-password')
  @Public()
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 5, windowSeconds: 60, keyBy: 'ip' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Konfirmasi reset password dengan token (anti-reuse 5 password terakhir)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token', 'newPassword'],
      properties: {
        token: { type: 'string', example: 'token_dari_forgot_password' },
        newPassword: { type: 'string', example: 'PasswordBaru123!' },
      },
    },
  })
  @ApiOkResponse({ description: 'Password berhasil di-reset' })
  async resetPassword(
    @Body(new ZodValidationPipe(authSchema.ConfirmPasswordResetSchema))
    body: authSchema.ConfirmPasswordResetInput,
    @Req() req: express.Request,
  ) {
    return this.passwordManagementService.confirmPasswordReset(
      body.token,
      body.newPassword,
      extractClientMeta(req),
    );
  }

  @Post('change-password')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ganti password akun yang sedang login' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['currentPassword', 'newPassword'],
      properties: {
        currentPassword: { type: 'string', example: 'PasswordLama123!' },
        newPassword: { type: 'string', example: 'PasswordBaru456!' },
      },
    },
  })
  @ApiOkResponse({ description: 'Password berhasil diganti' })
  async changePassword(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(authSchema.ChangePasswordSchema))
    body: authSchema.ChangePasswordInput,
    @Req() req: express.Request,
  ) {
    return this.passwordManagementService.changePassword(
      actor.userId,
      body.currentPassword,
      body.newPassword,
      extractClientMeta(req),
    );
  }

  @Get('password-history/:userId')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({ summary: 'Lihat riwayat pergantian password user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiOkResponse({
    description: 'Riwayat pergantian password berhasil diambil',
  })
  async passwordHistory(
    @Param('userId') userId: string,
    @Query(new ZodValidationPipe(paginationSchema.PaginationQuerySchema))
    query: paginationSchema.PaginationQueryInput,
  ) {
    return this.passwordManagementService.getPasswordHistory(userId, query);
  }

  @Get('login-attempts')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary: 'Lihat audit riwayat percobaan login (sukses & gagal)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({ name: 'email', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: ['SUCCESS', 'FAILED'] })
  @ApiQuery({ name: 'method', required: false, enum: ['manual', 'google'] })
  @ApiOkResponse({ description: 'Daftar login attempts berhasil diambil' })
  async loginAttempts(
    @Query(new ZodValidationPipe(paginationSchema.PaginationQuerySchema))
    query: paginationSchema.PaginationQueryInput,
    @Query('email') email?: string,
    @Query('status') status?: 'SUCCESS' | 'FAILED',
    @Query('method') method?: 'manual' | 'google',
  ) {
    return this.loginAuditService.listAttempts(query, {
      email,
      status,
      method,
    });
  }

  @Get('me')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary: 'Ambil profil, role, permission, dan status kelengkapan user aktif',
  })
  @ApiOkResponse({ description: 'Data akun aktif berhasil dimuat' })
  async me(@CurrentActor() actor: actorType.ActiveActor) {
    return this.accountSessionService.getCurrentAccount(actor);
  }

  @Post('complete-profile')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Lengkapi data wajib akun (nomor HP, dan opsional username/nama lengkap) terutama setelah login Google',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['phoneNumber'],
      properties: {
        phoneNumber: { type: 'string', example: '081234567890' },
        username: { type: 'string', example: 'budi.santoso' },
        fullName: { type: 'string', example: 'Budi Santoso' },
      },
    },
  })
  @ApiOkResponse({ description: 'Data profil wajib berhasil dilengkapi' })
  async completeProfile(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(authSchema.CompleteProfileSchema))
    body: authSchema.CompleteProfileInput,
  ) {
    return this.accountSessionService.completeProfile(actor, body);
  }

  @Get('sessions')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary:
      'Lihat daftar perangkat/sesi aktif (Web & Mobile/Android) beserta detail pemilik akun & perangkatnya',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    type: String,
    description: 'Filter sesi milik userId tertentu (khusus owner/admin)',
  })
  @ApiQuery({
    name: 'all',
    required: false,
    type: Boolean,
    description: 'Tampilkan semua sesi aktif lintas user (khusus owner/admin)',
  })
  @ApiOkResponse({ description: 'Daftar sesi aktif berhasil dimuat' })
  async listSessions(
    @CurrentActor() actor: actorType.ActiveActor,
    @Query('userId') userId?: string,
    @Query('all') all?: string,
  ) {
    return this.tokenSessionService.listActiveSessions(actor, {
      userId: userId?.trim() || undefined,
      all: all === 'true',
    });
  }

  @Post('logout-all')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Revoke semua refresh token aktif di semua perangkat dan hapus cookie web',
  })
  @ApiOkResponse({ description: 'Semua sesi perangkat berhasil dicabut' })
  async logoutAll(
    @CurrentActor() actor: actorType.ActiveActor,
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ) {
    const result = await this.tokenSessionService.revokeAllUserSessions(
      actor.userId,
    );
    this.tokenCookieAdapter.clearRefreshToken(res);
    return {
      loggedOutAll: true,
      ...result,
    };
  }

  @Delete('sessions/:sessionId')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary: 'Cabut sesi spesifik per perangkat berdasarkan sessionId',
  })
  @ApiOkResponse({ description: 'Sesi perangkat berhasil dicabut' })
  async revokeSession(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param(new ZodValidationPipe(authSchema.SessionIdParamSchema))
    params: authSchema.SessionIdParamInput,
    @Res({ passthrough: true }) res: tokenCookieAdapter_1.CookieResponse,
  ) {
    const result = await this.tokenSessionService.revokeSpecificSession(
      actor,
      params.sessionId,
    );
    if (actor.sessionId && actor.sessionId === params.sessionId) {
      this.tokenCookieAdapter.clearRefreshToken(res);
    }
    return result;
  }
}