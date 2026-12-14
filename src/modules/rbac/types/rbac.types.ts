export type PanelContextKey =
  | 'main_panel'
  | 'personal_workspace'
  | 'corvyn_team'
  | 'business_hub'
  | 'client_order';

export const PANEL_CONTEXT_KEYS: readonly PanelContextKey[] = [
  'main_panel',
  'personal_workspace',
  'corvyn_team',
  'business_hub',
  'client_order',
] as const;

export const SYSTEM_ROLE_CODES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  TEAM_MEMBER: 'team_member',
  CLIENT: 'client',
} as const;

export type SystemRoleCode =
  (typeof SYSTEM_ROLE_CODES)[keyof typeof SYSTEM_ROLE_CODES];

export const PERMISSION_CODES = {
  // RBAC
  RBAC_READ: 'rbac.read',
  ROLE_MANAGE: 'rbac.role.manage',
  PERMISSION_MANAGE: 'rbac.permission.manage',

  // Panel & Workspace
  PANEL_MAIN_MANAGE: 'panel.main.manage',
  WORKSPACE_PERSONAL_MANAGE: 'workspace.personal.manage',

  // CMS Landing Page
  CMS_MANAGE: 'cms.manage',

  // App Config & Maintenance
  APP_CONFIG_READ: 'app_config.read',
  APP_CONFIG_MANAGE: 'app_config.manage',

  // Tim Corvyn
  TEAM_CORVYN_READ: 'team.corvyn.read',
  TEAM_CORVYN_MANAGE: 'team.corvyn.manage',

  // Bisnis & Order
  BUSINESS_MANAGE: 'business.manage',
  ORDERS_MANAGE: 'orders.manage',
  ORDERS_CLIENT_READ: 'orders.client.read',

  // Vault & Audit Activity
  VAULT_MANAGE: 'vault.manage',
  ACTIVITY_READ: 'activity.read',
} as const;

export type PermissionCode =
  (typeof PERMISSION_CODES)[keyof typeof PERMISSION_CODES];

export const ALL_PERMISSION_CODES: PermissionCode[] = Object.values(
  PERMISSION_CODES,
);

export const ROUTE_KEYS = {
  ADMIN_OVERVIEW: 'admin.overview',
  ADMIN_CMS: 'admin.cms',
  ADMIN_APP_CONFIG: 'admin.app_config',
  ADMIN_ROLES: 'admin.roles',
  WORKSPACE_HOME: 'workspace.home',
  CORVYN_HOME_BOARD: 'corvyn_home.board',
  BUSINESS_OVERVIEW: 'business.overview',
  CLIENT_ORDERS: 'client.orders',
} as const;

export type RouteKey = (typeof ROUTE_KEYS)[keyof typeof ROUTE_KEYS];