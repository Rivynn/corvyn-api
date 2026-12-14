import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import authConfig from '@config/auth.config';

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  avatarUrl?: string;
}

@Injectable()
export class GoogleTokenAdapter {
  private readonly oauthClient: OAuth2Client;

  constructor(
    @Inject(authConfig.KEY)
    private readonly authCfg: config.ConfigType<typeof authConfig>,
  ) {
    this.oauthClient = new OAuth2Client(
      this.authCfg.googleClientId || undefined,
    );
  }

  async verifyIdToken(idToken: string): Promise<VerifiedGoogleProfile> {
    if (!this.authCfg.googleClientId) {
      throw new DomainException({
        code: ERROR_CODES.EXTERNAL_DEPENDENCY_FAILED,
        message: 'GOOGLE_CLIENT_ID belum dikonfigurasi di environment',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }

    const ticket = await this.oauthClient.verifyIdToken({
      idToken,
      audience: this.authCfg.googleClientId,
    });

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Token Google tidak valid atau tidak memuat email',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    return {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: Boolean(payload.email_verified),
      fullName: payload.name ?? payload.email.split('@')[0] ?? 'User',
      avatarUrl: payload.picture,
    };
  }
}
