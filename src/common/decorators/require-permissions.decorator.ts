import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSIONS_KEY = 'required_permissions';
export const REQUIRED_PERMISSIONS_MODE_KEY = 'required_permissions_mode';

export type PermissionMatchMode = 'all' | 'any';

/** Wajib memiliki SEMUA permission yang disebutkan */
export const RequirePermissions = (
  ...permissionCodes: string[]
): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissionCodes);

/** Cukup memiliki SALAH SATU dari permission yang disebutkan */
export const RequireAnyPermission = (
  ...permissionCodes: string[]
): MethodDecorator & ClassDecorator => {
  return (
    target: object,
    key?: string | symbol,
    descriptor?: PropertyDescriptor,
  ) => {
    SetMetadata(REQUIRED_PERMISSIONS_KEY, permissionCodes)(
      target,
      key as string | symbol,
      descriptor as PropertyDescriptor,
    );
    SetMetadata(REQUIRED_PERMISSIONS_MODE_KEY, 'any')(
      target,
      key as string | symbol,
      descriptor as PropertyDescriptor,
    );
  };
};