import { registerAs } from '@nestjs/config';

export default registerAs('auth', () => ({
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
  accessTtlSeconds: Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900), // 15 menit
  refreshTtlSeconds: Number(process.env.JWT_REFRESH_TTL_SECONDS ?? 604800), // 7 hari
  refreshCookieName: process.env.REFRESH_COOKIE_NAME ?? 'corvyn_rt',
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  defaultRegisterRoleCode: process.env.DEFAULT_REGISTER_ROLE_CODE ?? 'client',
}));
