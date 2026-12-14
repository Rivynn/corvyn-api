import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import appConfig from '../../config/app.config';
import authConfig from '../../config/auth.config';

export interface CookieResponse {
  cookie(name: string, val: string, options: Record<string, unknown>): void;
  clearCookie(name: string, options: Record<string, unknown>): void;
}

@Injectable()
export class TokenCookieAdapter {
  constructor(
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
  ) {}

  setRefreshToken(res: CookieResponse, token: string, maxAgeMs: number): void {
    const isProd = this.appCfg.nodeEnv === 'production';
    res.cookie(this.authCfg.refreshCookieName, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'strict' : 'lax',
      path: '/',
      maxAge: maxAgeMs,
    });
  }

  clearRefreshToken(res: CookieResponse): void {
    const isProd = this.appCfg.nodeEnv === 'production';
    res.clearCookie(this.authCfg.refreshCookieName, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'strict' : 'lax',
      path: '/',
    });
  }
}
