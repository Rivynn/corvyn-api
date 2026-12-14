import { SetMetadata } from '@nestjs/common';

export type ResourceAction = 'create' | 'read' | 'update' | 'delete';

export type ProtectedResource =
  | 'cms'
  | 'app_config'
  | 'rbac'
  | 'users'
  | 'notifications';

export interface ResourceAccessRequirement {
  resource: ProtectedResource;
  action: ResourceAction;
}

export const REQUIRED_RESOURCE_ACCESS_KEY = 'required_resource_access';

export const RequireResourceAccess = (
  resource: ProtectedResource,
  action: ResourceAction,
): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRED_RESOURCE_ACCESS_KEY, {
    resource,
    action,
  } satisfies ResourceAccessRequirement);