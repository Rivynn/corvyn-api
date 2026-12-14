export type PanelContextKey =
  | 'main_panel'
  | 'personal_workspace'
  | 'corvyn_team'
  | 'business_hub'
  | 'client_order';

export const SYSTEM_ROLE_CODES = {
  OWNER: 'owner',
  ADMIN: 'admin',
} as const;

export const PERMISSION_CODES = {
  ROLE_MANAGE: 'rbac.role.manage',
  PERMISSION_MANAGE: 'rbac.permission.manage',
  PANEL_MAIN_MANAGE: 'panel.main.manage',
  WORKSPACE_PERSONAL_MANAGE: 'workspace.personal.manage',
  TEAM_CORVYN_READ: 'team.corvyn.read',
  TEAM_CORVYN_MANAGE: 'team.corvyn.manage',
  BUSINESS_MANAGE: 'business.manage',
  ORDERS_MANAGE: 'orders.manage',
  ORDERS_CLIENT_READ: 'orders.client.read',
  VAULT_MANAGE: 'vault.manage',
  ACTIVITY_READ: 'activity.read',
} as const;

export type PermissionCode =
  (typeof PERMISSION_CODES)[keyof typeof PERMISSION_CODES];
