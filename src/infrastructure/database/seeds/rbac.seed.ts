import { EntityManager } from 'typeorm';
import { MenuItemEntity } from '@modules/rbac/entities/menu-item.entity';
import { PermissionEntity } from '@modules/rbac/entities/permission.entity';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { PanelContextKey } from '@modules/rbac/types/rbac.types';

const PERMISSIONS = [
  // RBAC
  {
    code: 'rbac.read',
    module: 'rbac',
    description: 'Lihat daftar role dan permission',
  },
  {
    code: 'rbac.role.manage',
    module: 'rbac',
    description: 'Tambah, ubah, dan hapus role',
  },
  {
    code: 'rbac.permission.manage',
    module: 'rbac',
    description: 'Atur permission pada role',
  },

  // App Config & Maintenance
  {
    code: 'app_config.read',
    module: 'app_config',
    description: 'Lihat konfigurasi aplikasi dan status maintenance',
  },
  {
    code: 'app_config.update',
    module: 'app_config',
    description: 'Ubah konfigurasi aplikasi dan mode maintenance',
  },

  // CMS Landing Page (Granular CRUD)
  {
    code: 'cms.read',
    module: 'cms',
    description: 'Lihat daftar section CMS landing page',
  },
  {
    code: 'cms.create',
    module: 'cms',
    description: 'Buat section CMS landing page baru',
  },
  {
    code: 'cms.update',
    module: 'cms',
    description: 'Ubah konten section CMS landing page',
  },
  {
    code: 'cms.delete',
    module: 'cms',
    description: 'Hapus section CMS tambahan',
  },

  // Workspace, Tim, Bisnis, Order, Vault, Activity
  {
    code: 'workspace.personal.manage',
    module: 'workspace',
    description: 'Kelola workspace pribadi',
  },
  {
    code: 'team.corvyn.read',
    module: 'team',
    description: 'Lihat data tim Corvyn',
  },
  {
    code: 'team.corvyn.manage',
    module: 'team',
    description: 'Kelola task & tim Corvyn',
  },
  {
    code: 'business.manage',
    module: 'business',
    description: 'Kelola bisnis & katalog',
  },
  {
    code: 'orders.manage',
    module: 'orders',
    description: 'Kelola order',
  },
  {
    code: 'orders.client.read',
    module: 'orders',
    description: 'Lihat order client',
  },
  {
    code: 'vault.manage',
    module: 'vault',
    description: 'Kelola catatan & vault',
  },
  {
    code: 'activity.read',
    module: 'activity',
    description: 'Lihat activity log',
  },
];

const ROLES: Array<{
  code: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  panelKey: PanelContextKey;
  defaultRoute: string;
  isSingleAccount: boolean;
  canManageRoles: boolean;
  isSystem: boolean;
  permissions: string[] | '*';
}> = [
  {
    code: 'owner',
    name: 'Owner',
    description:
      'Pemilik tunggal sistem dengan akses penuh dan pengatur role/permission',
    icon: 'tabler-crown',
    color: '#059669',
    panelKey: 'main_panel',
    defaultRoute: 'admin.overview',
    isSingleAccount: true,
    canManageRoles: true,
    isSystem: true,
    permissions: '*',
  },
  {
    code: 'admin',
    name: 'Admin',
    description:
      'CRUD penuh CMS, kelola bisnis & tim; hanya bisa lihat RBAC & App Config',
    icon: 'tabler-shield-check',
    color: '#0284c7',
    panelKey: 'main_panel',
    defaultRoute: 'admin.cms',
    isSingleAccount: false,
    canManageRoles: false,
    isSystem: true,
    permissions: [
      'rbac.read',
      'app_config.read',
      'cms.read',
      'cms.create',
      'cms.update',
      'cms.delete',
      'team.corvyn.read',
      'team.corvyn.manage',
      'business.manage',
      'orders.manage',
      'vault.manage',
      'activity.read',
    ],
  },
  {
    code: 'team_member',
    name: 'Corvyn Team',
    description: 'Anggota tim Corvyn',
    icon: 'tabler-users-group',
    color: '#7c3aed',
    panelKey: 'corvyn_team',
    defaultRoute: 'corvyn_home.board',
    isSingleAccount: false,
    canManageRoles: false,
    isSystem: false,
    permissions: ['team.corvyn.read', 'team.corvyn.manage', 'vault.manage'],
  },
  {
    code: 'client',
    name: 'Client',
    description: 'Akses tracking order klien',
    icon: 'tabler-package',
    color: '#d97706',
    panelKey: 'client_order',
    defaultRoute: 'client.orders',
    isSingleAccount: false,
    canManageRoles: false,
    isSystem: false,
    permissions: ['orders.client.read'],
  },
];

const MENUS: Array<{
  key: string;
  label: string;
  panelKey: PanelContextKey;
  route: string;
  icon: string;
  color?: string;
  requiredPermission?: string;
  sortOrder: number;
}> = [
  {
    key: 'admin_overview',
    label: 'Ringkasan',
    panelKey: 'main_panel',
    route: 'admin.overview',
    icon: 'tabler-layout-dashboard',
    color: '#059669',
    requiredPermission: 'activity.read',
    sortOrder: 1,
  },
  {
    key: 'admin_cms',
    label: 'CMS Landing Page',
    panelKey: 'main_panel',
    route: 'admin.cms',
    icon: 'tabler-layout-grid',
    color: '#0284c7',
    requiredPermission: 'cms.read',
    sortOrder: 2,
  },
  {
    key: 'admin_app_config',
    label: 'Konfigurasi Aplikasi',
    panelKey: 'main_panel',
    route: 'admin.app_config',
    icon: 'tabler-settings',
    color: '#059669',
    requiredPermission: 'app_config.read',
    sortOrder: 3,
  },
  {
    key: 'admin_roles',
    label: 'Role & Permission',
    panelKey: 'main_panel',
    route: 'admin.roles',
    icon: 'tabler-key',
    color: '#059669',
    requiredPermission: 'rbac.read',
    sortOrder: 4,
  },
  {
    key: 'personal_ws',
    label: 'Workspace Pribadi',
    panelKey: 'personal_workspace',
    route: 'workspace.home',
    icon: 'tabler-user-check',
    color: '#10b981',
    requiredPermission: 'workspace.personal.manage',
    sortOrder: 10,
  },
  {
    key: 'corvyn_home',
    label: 'Corvyn Home',
    panelKey: 'corvyn_team',
    route: 'corvyn_home.board',
    icon: 'tabler-users-group',
    color: '#7c3aed',
    requiredPermission: 'team.corvyn.read',
    sortOrder: 20,
  },
  {
    key: 'business_hub',
    label: 'Pengelola Bisnis',
    panelKey: 'business_hub',
    route: 'business.overview',
    icon: 'tabler-briefcase',
    color: '#0d9488',
    requiredPermission: 'business.manage',
    sortOrder: 30,
  },
  {
    key: 'client_order',
    label: 'Order Saya',
    panelKey: 'client_order',
    route: 'client.orders',
    icon: 'tabler-shopping-bag',
    color: '#d97706',
    requiredPermission: 'orders.client.read',
    sortOrder: 40,
  },
];

export async function seedRbacAndMenus(manager: EntityManager) {
  const permRepo = manager.getRepository(PermissionEntity);
  const roleRepo = manager.getRepository(RoleEntity);
  const menuRepo = manager.getRepository(MenuItemEntity);

  const permMap = new Map<string, PermissionEntity>();
  for (const item of PERMISSIONS) {
    let perm = await permRepo.findOne({ where: { code: item.code } });
    if (!perm) {
      perm = permRepo.create(item);
    } else {
      perm.module = item.module;
      perm.description = item.description;
    }
    perm = await permRepo.save(perm);
    permMap.set(perm.code, perm);
  }

  const roleMap = new Map<string, RoleEntity>();
  for (const item of ROLES) {
    const assignedPerms =
      item.permissions === '*'
        ? Array.from(permMap.values())
        : item.permissions
          .map((code) => permMap.get(code))
          .filter((p): p is PermissionEntity => Boolean(p));

    let role = await roleRepo.findOne({ where: { code: item.code } });
    if (!role) {
      role = roleRepo.create({
        code: item.code,
        name: item.name,
        description: item.description,
        icon: item.icon,
        color: item.color,
        panelKey: item.panelKey,
        defaultRoute: item.defaultRoute,
        isSingleAccount: item.isSingleAccount,
        canManageRoles: item.canManageRoles,
        isSystem: item.isSystem,
        permissions: assignedPerms,
      });
    } else {
      role.name = item.name;
      role.description = item.description;
      role.icon = item.icon;
      role.color = item.color;
      role.panelKey = item.panelKey;
      role.defaultRoute = item.defaultRoute;
      role.isSingleAccount = item.isSingleAccount;
      role.canManageRoles = item.canManageRoles;
      role.isSystem = item.isSystem;
      role.permissions = assignedPerms;
    }

    role = await roleRepo.save(role);
    roleMap.set(role.code, role);
  }

  for (const item of MENUS) {
    let menu = await menuRepo.findOne({ where: { key: item.key } });
    if (!menu) {
      menu = menuRepo.create({
        key: item.key,
        label: item.label,
        panelKey: item.panelKey,
        route: item.route,
        icon: item.icon,
        color: item.color ?? null,
        requiredPermission: item.requiredPermission ?? null,
        sortOrder: item.sortOrder,
        isActive: true,
      });
    } else {
      menu.label = item.label;
      menu.panelKey = item.panelKey;
      menu.route = item.route;
      menu.icon = item.icon;
      menu.color = item.color ?? null;
      menu.requiredPermission = item.requiredPermission ?? null;
      menu.sortOrder = item.sortOrder;
      menu.isActive = true;
    }
    await menuRepo.save(menu);
  }

  return roleMap;
}