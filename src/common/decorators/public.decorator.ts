import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Menandai route/controller sebagai publik (tidak mensyaratkan token autentikasi
 * ketika guard autentikasi aktif).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
