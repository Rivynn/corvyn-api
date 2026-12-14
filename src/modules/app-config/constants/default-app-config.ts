export const DEFAULT_APP_CONFIG = {
  configKey: 'primary',
  appName: 'Corvyn Home',
  appShortName: 'Corvyn',
  tagline:
    'Platform workspace, kolaborasi tim, dan layanan digital modern untuk membantu kamu bekerja lebih terstruktur.',
  logoUrl: '/api/v1/files/public/branding/corvyn-logo-light.svg',
  logoDarkUrl: '/api/v1/files/public/branding/corvyn-logo-dark.svg',
  faviconUrl: '/api/v1/files/public/branding/corvyn-favicon.ico',
  supportEmail: 'rizkifirdaus2902@gmail.com',
  supportPhone: '+6285136373842',
  defaultLocale: 'id',
  defaultTimezone: 'Asia/Makassar',
  maintenanceMode: false,
  maintenanceTitle: 'Pemeliharaan Sistem Terjadwal',
  maintenanceMessage:
    'Kami sedang melakukan pembaruan dan peningkatan performa layanan agar pengalamanmu semakin lancar. Silakan coba beberapa saat lagi.',
  maintenanceEstimatedEndAt: null,
  maintenanceAllowBypass: true,
  isLockedDefault: true,
} as const;